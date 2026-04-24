import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import bcrypt from 'bcryptjs';
import type { School, ApplicationStatus, DashboardStats, ApplicationActivity } from '../src/types';

// User type for authentication
export interface User {
  id: string;
  email: string;
  passwordHash: string;
  role: 'admin' | 'user';
  isActive: boolean;
  createdAt: number;
  updatedAt: number;
  lastLoginAt: number | null;
}

// Extended application with userId - must include all Application fields
export interface ApplicationWithUser {
  id: string;
  userId: string;
  schoolId: string;
  schoolName: string;
  status: ApplicationStatus;
  submitDate: string | null;
  examDate: string | null;
  interviewDate: string | null;
  applicationMethod: string;
  openGrades: string;
  notes: string;
  createdAt: number;
  updatedAt: number;
}

interface SchoolTrackerDB extends DBSchema {
  users: {
    key: string;
    value: User;
    indexes: {
      'by-email': string;
    };
  };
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
    value: ApplicationWithUser;
    indexes: {
      'by-user': string;
      'by-school': string;
      'by-status': string;
      'by-updated': number;
    };
  };
  activities: {
    key: string;
    value: ApplicationActivity & { userId: string };
    indexes: {
      'by-user': string;
      'by-timestamp': number;
    };
  };
}

const DB_NAME = 'SchoolTrackerDB';
const DB_VERSION = 3; // Bumped for users store

let dbPromise: Promise<IDBPDatabase<SchoolTrackerDB>> | null = null;

export function getDB(): Promise<IDBPDatabase<SchoolTrackerDB>> {
  if (!dbPromise) {
    dbPromise = openDB<SchoolTrackerDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        // Users store (new in v3)
        if (!db.objectStoreNames.contains('users')) {
          const userStore = db.createObjectStore('users', { keyPath: 'id' });
          userStore.createIndex('by-email', 'email', { unique: true });
        }

        // Schools store
        if (!db.objectStoreNames.contains('schools')) {
          const schoolStore = db.createObjectStore('schools', { keyPath: 'id' });
          schoolStore.createIndex('by-name', 'name');
          schoolStore.createIndex('by-band', 'band');
          schoolStore.createIndex('by-district', 'district');
        }

        // Applications store (with userId index in v3)
        if (!db.objectStoreNames.contains('applications')) {
          const appStore = db.createObjectStore('applications', { keyPath: 'id' });
          appStore.createIndex('by-user', 'userId');
          appStore.createIndex('by-school', 'schoolId');
          appStore.createIndex('by-status', 'status');
          appStore.createIndex('by-updated', 'updatedAt');
        }

        // Activities store (with userId in v3)
        if (!db.objectStoreNames.contains('activities')) {
          const activityStore = db.createObjectStore('activities', { keyPath: 'id' });
          activityStore.createIndex('by-user', 'userId');
          activityStore.createIndex('by-timestamp', 'timestamp');
        }
      },
    });
  }
  return dbPromise;
}

// Generate unique ID
export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

// User operations
export async function getUserByEmail(email: string): Promise<User | undefined> {
  const db = await getDB();
  return db.getFromIndex('users', 'by-email', email.toLowerCase());
}

export async function getUserById(id: string): Promise<User | undefined> {
  const db = await getDB();
  return db.get('users', id);
}

export async function createUser(user: User): Promise<void> {
  const db = await getDB();
  await db.put('users', user);
}

export async function updateUser(user: User): Promise<void> {
  const db = await getDB();
  await db.put('users', { ...user, updatedAt: Date.now() });
}

export async function getAllUsers(): Promise<User[]> {
  const db = await getDB();
  return db.getAll('users');
}

export async function deleteUser(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('users', id);
}

// Seed admin user
export async function seedAdminUser(): Promise<void> {
  const existingAdmin = await getUserByEmail('ninghsu267@qq.com');
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash('imissMarcus1222!', 12);
    const adminUser: User = {
      id: 'admin-' + generateId(),
      email: 'ninghsu267@qq.com',
      passwordHash,
      role: 'admin',
      isActive: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      lastLoginAt: null,
    };
    await createUser(adminUser);
    console.log('Admin user created');
  }
}

// School operations (unchanged but updated to work with new schema)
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

  if (filters.search) {
    const searchLower = filters.search.toLowerCase();
    schools = schools.filter(s =>
      (s.name && s.name.toLowerCase().includes(searchLower)) ||
      (s.district && s.district.toLowerCase().includes(searchLower))
    );
  }

  if (filters.band && filters.band.length > 0) {
    schools = schools.filter(s => s.band && filters.band.includes(s.band));
  }

  if (filters.type) {
    schools = schools.filter(s => s.type && s.type === filters.type);
  }

  if (filters.language) {
    schools = schools.filter(s => (s.instructionMode && s.instructionMode === filters.language) || (s.language && s.language === filters.language));
  }

  if (filters.district) {
    schools = schools.filter(s => s.district && s.district === filters.district);
  }

  if (filters.gender) {
    schools = schools.filter(s => s.gender && s.gender === filters.gender);
  }

  if (filters.openStatus) {
    schools = schools.filter(s => s.openStatus && s.openStatus === filters.openStatus);
  }

  return schools;
}

// Application operations (with user isolation)
export async function getApplicationsByUser(userId: string): Promise<ApplicationWithUser[]> {
  const db = await getDB();
  return db.getAllFromIndex('applications', 'by-user', userId);
}

export async function getApplicationById(id: string): Promise<ApplicationWithUser | undefined> {
  const db = await getDB();
  return db.get('applications', id);
}

export async function getApplicationBySchoolId(schoolId: string, userId: string): Promise<ApplicationWithUser | undefined> {
  const db = await getDB();
  const apps = await db.getAllFromIndex('applications', 'by-school', schoolId);
  return apps.find(app => app.userId === userId);
}

export async function addApplication(application: ApplicationWithUser): Promise<void> {
  const db = await getDB();
  await db.put('applications', application);

  // Track activity
  const activity: ApplicationActivity & { userId: string } = {
    id: generateId(),
    userId: application.userId,
    applicationId: application.id,
    schoolName: application.schoolName,
    activityType: 'picked',
    newStatus: application.status,
    timestamp: Date.now(),
  };
  await db.put('activities', activity);
}

export async function updateApplication(application: ApplicationWithUser): Promise<void> {
  const db = await getDB();
  const oldApp = await db.get('applications', application.id);
  const oldStatus = oldApp?.status;

  await db.put('applications', { ...application, updatedAt: Date.now() });

  if (oldStatus && oldStatus !== application.status) {
    const activity: ApplicationActivity & { userId: string } = {
      id: generateId(),
      userId: application.userId,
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

// Activity operations
export async function getActivitiesByUser(userId: string): Promise<(ApplicationActivity & { userId: string })[]> {
  const db = await getDB();
  const activities = await db.getAllFromIndex('activities', 'by-user', userId);
  return activities.sort((a, b) => b.timestamp - a.timestamp);
}

// Dashboard stats (user-specific)
export async function getDashboardStats(userId: string): Promise<DashboardStats> {
  const applications = await getApplicationsByUser(userId);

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
export async function clearAllData(): Promise<void> {
  const db = await getDB();
  await db.clear('schools');
  await db.clear('applications');
  await db.clear('activities');
}

// Seed schools from JSON data
export async function seedSchoolsIfNeeded(): Promise<void> {
  const db = await getDB();
  const count = await db.count('schools');

  if (count === 0) {
    const { default: schoolsData } = await import('../src/data/schools.json');
    const schools = schoolsData as School[];
    const tx = db.transaction('schools', 'readwrite');
    await Promise.all([
      ...schools.map(school => tx.store.put(school)),
      tx.done,
    ]);
    console.log(`Seeded ${schools.length} schools`);
  }
}

// Initialize database with admin and schools
export async function initializeDatabase(): Promise<void> {
  await seedAdminUser();
  await seedSchoolsIfNeeded();
}
