import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { School, Application, ApplicationStatus, DashboardStats, ApplicationActivity } from '../types';
import schoolsData from '../data/schools.json';
import applicationsData from '../data/applications.json';

interface SchoolTrackerDB extends DBSchema {
  schools: {
    key: string;
    value: School;
    indexes: {
      'by-name': string;
      'by-band': string;
      'by-district': string;
    };
  };
  applications: {
    key: string;
    value: Application;
    indexes: {
      'by-school': string;
      'by-status': string;
      'by-updated': number;
    };
  };
  activities: {
    key: string;
    value: ApplicationActivity;
    indexes: {
      'by-timestamp': number;
    };
  };
}

const DB_NAME = 'SchoolTrackerDB';
const DB_VERSION = 2;

let dbPromise: Promise<IDBPDatabase<SchoolTrackerDB>> | null = null;

export function getDB(): Promise<IDBPDatabase<SchoolTrackerDB>> {
  if (!dbPromise) {
    dbPromise = openDB<SchoolTrackerDB>(DB_NAME, DB_VERSION, {
      upgrade(db, oldVersion) {
        // Schools store
        if (!db.objectStoreNames.contains('schools')) {
          const schoolStore = db.createObjectStore('schools', { keyPath: 'id' });
          schoolStore.createIndex('by-name', 'name');
          schoolStore.createIndex('by-band', 'band');
          schoolStore.createIndex('by-district', 'district');
        }

        // Applications store
        if (!db.objectStoreNames.contains('applications')) {
          const appStore = db.createObjectStore('applications', { keyPath: 'id' });
          appStore.createIndex('by-school', 'schoolId');
          appStore.createIndex('by-status', 'status');
          appStore.createIndex('by-updated', 'updatedAt');
        }

        // Activities store (v2+)
        if (oldVersion < 2 && !db.objectStoreNames.contains('activities')) {
          const activityStore = db.createObjectStore('activities', { keyPath: 'id' });
          activityStore.createIndex('by-timestamp', 'timestamp');
        }
      },
    });
  }
  return dbPromise;
}

// School operations
export async function getAllSchools(): Promise<School[]> {
  const db = await getDB();
  return db.getAll('schools');
}

export async function getSchoolById(id: string): Promise<School | undefined> {
  const db = await getDB();
  return db.get('schools', id);
}

export async function addSchool(school: School): Promise<void> {
  const db = await getDB();
  await db.put('schools', school);
}

export async function addSchools(schools: School[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('schools', 'readwrite');
  await Promise.all([
    ...schools.map(school => tx.store.put(school)),
    tx.done,
  ]);
}

export async function searchSchools(query: string): Promise<School[]> {
  const db = await getDB();
  const allSchools = await db.getAll('schools');
  const lowerQuery = query.toLowerCase();
  return allSchools.filter(
    school =>
      (school.name && school.name.toLowerCase().includes(lowerQuery)) ||
      (school.district && school.district.toLowerCase().includes(lowerQuery)) ||
      (school.band && school.band.toLowerCase().includes(lowerQuery))
  );
}

export async function filterSchools(filters: {
  search: string;
  band: string[];
  type: string;
  language: string;
  district: string;
  gender: string;
  openStatus: string;
}): Promise<School[]> {
  const db = await getDB();
  let schools = await db.getAll('schools');

  // Filter by search
  if (filters.search) {
    const searchLower = filters.search.toLowerCase();
    schools = schools.filter(s =>
      (s.name && s.name.toLowerCase().includes(searchLower)) ||
      (s.district && s.district.toLowerCase().includes(searchLower))
    );
  }

  // Filter by band (multi-select)
  if (filters.band && filters.band.length > 0) {
    schools = schools.filter(s => s.band && filters.band.includes(s.band));
  }

  // Filter by type
  if (filters.type) {
    schools = schools.filter(s => s.type && s.type === filters.type);
  }

  // Filter by language/instruction mode
  if (filters.language) {
    schools = schools.filter(s => (s.instructionMode && s.instructionMode === filters.language) || (s.language && s.language === filters.language));
  }

  // Filter by district
  if (filters.district) {
    schools = schools.filter(s => s.district && s.district === filters.district);
  }

  // Filter by gender
  if (filters.gender) {
    schools = schools.filter(s => s.gender && s.gender === filters.gender);
  }

  // Filter by open status
  if (filters.openStatus) {
    schools = schools.filter(s => s.openStatus && s.openStatus === filters.openStatus);
  }

  return schools;
}

// Application operations
export async function getAllApplications(): Promise<Application[]> {
  const db = await getDB();
  return db.getAll('applications');
}

export async function getApplicationById(id: string): Promise<Application | undefined> {
  const db = await getDB();
  return db.get('applications', id);
}

export async function getApplicationBySchoolId(schoolId: string): Promise<Application | undefined> {
  const db = await getDB();
  const apps = await db.getAllFromIndex('applications', 'by-school', schoolId);
  return apps[0];
}

export async function addApplication(application: Application): Promise<void> {
  const db = await getDB();
  await db.put('applications', application);

  // Track activity: school was picked for application
  const activity: ApplicationActivity = {
    id: `activity-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    applicationId: application.id,
    schoolName: application.schoolName,
    activityType: 'picked',
    newStatus: application.status,
    timestamp: Date.now(),
  };
  await db.put('activities', activity);
}

export async function updateApplication(application: Application): Promise<void> {
  const db = await getDB();

  // Get old application to check for status change
  const oldApp = await db.get('applications', application.id);
  const oldStatus = oldApp?.status;

  await db.put('applications', application);

  // Track activity if status changed
  if (oldStatus && oldStatus !== application.status) {
    const activity: ApplicationActivity = {
      id: `activity-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      applicationId: application.id,
      schoolName: application.schoolName,
      activityType: 'status_updated',
      oldStatus: oldStatus,
      newStatus: application.status,
      timestamp: Date.now(),
    };
    await db.put('activities', activity);
  }
}

export async function deleteApplication(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('applications', id);
}

// Activity tracking
export async function addActivity(activity: ApplicationActivity): Promise<void> {
  const db = await getDB();
  await db.put('activities', activity);
}

export async function getAllActivities(): Promise<ApplicationActivity[]> {
  const db = await getDB();
  const activities = await db.getAll('activities');
  // Sort by timestamp descending (newest first)
  return activities.sort((a, b) => b.timestamp - a.timestamp);
}

export async function getApplicationsByStatus(status: ApplicationStatus): Promise<Application[]> {
  const db = await getDB();
  return db.getAllFromIndex('applications', 'by-status', status);
}

// Dashboard stats
export async function getDashboardStats(): Promise<DashboardStats> {
  const db = await getDB();
  const applications = await db.getAll('applications');

  const statusBreakdown: Record<ApplicationStatus, number> = {
    '待提交': 0,
    '已提交': 0,
    '待考试': 0,
    '已考试': 0,
    '面试中': 0,
    '已录取': 0,
    '已拒绝': 0,
    '已退出': 0,
  };

  let pendingSubmission = 0;
  let upcomingEvents = 0;
  const now = new Date();
  const weekFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  for (const app of applications) {
    statusBreakdown[app.status]++;

    if (app.status === '待提交') {
      pendingSubmission++;
    }

    // Check for upcoming events within 7 days
    const examDate = app.examDate ? new Date(app.examDate) : null;
    const interviewDate = app.interviewDate ? new Date(app.interviewDate) : null;

    if (examDate && examDate >= now && examDate <= weekFromNow) {
      upcomingEvents++;
    }
    if (interviewDate && interviewDate >= now && interviewDate <= weekFromNow) {
      upcomingEvents++;
    }
  }

  const completed = statusBreakdown['已录取'] + statusBreakdown['已拒绝'] + statusBreakdown['已退出'];

  return {
    totalTracked: applications.length,
    pendingSubmission,
    upcomingEvents,
    completed,
    statusBreakdown,
  };
}

// Database management
export async function needsInitialSeed(): Promise<boolean> {
  const db = await getDB();
  const count = await db.count('schools');
  return count === 0;
}

export async function clearAllData(): Promise<void> {
  const db = await getDB();
  await db.clear('schools');
  await db.clear('applications');
}

// Seed schools from JSON data
export async function seedSchoolsIfNeeded(): Promise<void> {
  const db = await getDB();
  const count = await db.count('schools');

  if (count === 0) {
    const schools = schoolsData as School[];
    const tx = db.transaction('schools', 'readwrite');
    await Promise.all([
      ...schools.map(school => tx.store.put(school)),
      tx.done,
    ]);
    console.log(`Seeded ${schools.length} schools`);
  }
}

// Force re-seed schools (update all)
export async function reSeedSchools(): Promise<void> {
  const db = await getDB();
  const schools = schoolsData as School[];

  // Clear and re-insert all schools
  await db.clear('schools');

  const tx = db.transaction('schools', 'readwrite');
  await Promise.all([
    ...schools.map(school => tx.store.put(school)),
    tx.done,
  ]);
  console.log(`Re-seeded ${schools.length} schools`);
}

// Import applications from JSON data
export async function importApplicationsFromExcel(): Promise<number> {
  const db = await getDB();
  const apps = applicationsData as Application[];

  // Clear existing applications
  await db.clear('applications');

  // Import new applications
  const tx = db.transaction('applications', 'readwrite');
  await Promise.all([
    ...apps.map(app => tx.store.put(app)),
    tx.done,
  ]);

  console.log(`Imported ${apps.length} applications`);
  return apps.length;
}
