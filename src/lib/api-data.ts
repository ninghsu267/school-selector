import { schoolsAPI, applicationsAPI, dashboardAPI } from './api-client';
import type { School, ApplicationStatus, DashboardStats, ApplicationActivity } from '../types';

// User type for authentication
export interface User {
  id: string;
  email: string;
  role: 'admin' | 'user';
  isActive: boolean;
  createdAt: number;
  updatedAt: number;
  lastLoginAt: number | null;
}

// Extended application with userId
export interface ApplicationWithUser {
  id: string;
  userId: string;
  schoolId: string;
  schoolName: string;
  status: ApplicationStatus | '';
  latestUpdateDate: string | null;
  applicationMethod: string | null;
  openGrades: string | null;
  notes: string | null;
  createdAt: number;
  updatedAt: number;
}

// Cache for schools
let schoolsCache: School[] | null = null;

// Generate unique ID (for local use, backend generates its own)
export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

// Initialize database (no-op for API, but kept for compatibility)
export async function initializeDatabase(): Promise<void> {
  // No-op - backend handles database
}

// User operations - these are handled by AuthContext, but we keep stubs for compatibility
export async function getUserByEmail(_email: string): Promise<User | undefined> {
  // Not needed with API - AuthContext handles this
  return undefined;
}

export async function getUserById(_id: string): Promise<User | undefined> {
  // Not needed with API - AuthContext handles this
  return undefined;
}

// School operations
export async function getAllSchools(): Promise<School[]> {
  if (schoolsCache) {
    return schoolsCache;
  }

  try {
    const response = await schoolsAPI.getAll();
    schoolsCache = response.data;
    return schoolsCache || [];
  } catch (error) {
    console.error('Error fetching schools:', error);
    return [];
  }
}

export async function getSchoolById(id: string): Promise<School | undefined> {
  try {
    const response = await schoolsAPI.getById(id);
    return response.data;
  } catch (error) {
    console.error('Error fetching school:', error);
    return undefined;
  }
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
  let schools = await getAllSchools();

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
    schools = schools.filter(s =>
      (s.instructionMode && s.instructionMode === filters.language) ||
      (s.language && s.language === filters.language)
    );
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

// Application operations
export async function getApplicationsByUser(_userId: string): Promise<ApplicationWithUser[]> {
  try {
    const response = await applicationsAPI.getAll();
    // Backend already filters by user via JWT
    return response.data.map((app: any) => ({
      ...app,
      latestUpdateDate: app.latestUpdateDate || null,
      createdAt: new Date(app.createdAt).getTime(),
      updatedAt: new Date(app.updatedAt).getTime(),
    }));
  } catch (error) {
    console.error('Error fetching applications:', error);
    return [];
  }
}

export async function getApplicationById(id: string): Promise<ApplicationWithUser | undefined> {
  // Get all and filter - backend could add a specific endpoint
  const apps = await getApplicationsByUser('');
  return apps.find(app => app.id === id);
}

export async function getApplicationBySchoolId(schoolId: string, userId: string): Promise<ApplicationWithUser | undefined> {
  const apps = await getApplicationsByUser(userId);
  return apps.find(app => app.schoolId === schoolId);
}

export async function addApplication(application: ApplicationWithUser): Promise<void> {
  try {
    await applicationsAPI.create({
      schoolId: application.schoolId,
      schoolName: application.schoolName,
      status: application.status,
      latestUpdateDate: application.latestUpdateDate,
      applicationMethod: application.applicationMethod,
      openGrades: application.openGrades,
      notes: application.notes,
    });
    // Clear schools cache to refresh tracked status
    schoolsCache = null;
  } catch (error) {
    console.error('Error creating application:', error);
    throw error;
  }
}

export async function updateApplication(application: ApplicationWithUser): Promise<void> {
  try {
    await applicationsAPI.update(application.id, {
      schoolId: application.schoolId,
      schoolName: application.schoolName,
      status: application.status,
      latestUpdateDate: application.latestUpdateDate,
      applicationMethod: application.applicationMethod,
      openGrades: application.openGrades,
      notes: application.notes,
    });
  } catch (error) {
    console.error('Error updating application:', error);
    throw error;
  }
}

export async function deleteApplication(id: string): Promise<void> {
  try {
    await applicationsAPI.delete(id);
    // Clear schools cache to refresh tracked status
    schoolsCache = null;
  } catch (error) {
    console.error('Error deleting application:', error);
    throw error;
  }
}

// Application log type
export interface ApplicationLog {
  id: string;
  applicationId: string;
  userId: string;
  action: 'created' | 'status_changed' | 'field_updated' | 'deleted';
  fieldName: string | null;
  oldValue: string | null;
  newValue: string | null;
  createdAt: string;
}

// Get application logs
export async function getApplicationLogs(applicationId: string): Promise<ApplicationLog[]> {
  try {
    const response = await applicationsAPI.getLogs(applicationId);
    return response.data.map((log: any) => ({
      ...log,
      createdAt: log.createdAt,
    }));
  } catch (error) {
    console.error('Error fetching application logs:', error);
    return [];
  }
}

// Dashboard stats
export async function getDashboardStats(_userId: string): Promise<DashboardStats> {
  try {
    const response = await dashboardAPI.getStats();
    return response.data;
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    return {
      totalTracked: 0,
      pendingSubmission: 0,
      upcomingEvents: 0,
      completed: 0,
      statusBreakdown: {
        '待提交': 0,
        '已提交': 0,
        '待考试': 0,
        '已考试': 0,
        '面试中': 0,
        '已录取': 0,
        '已拒绝': 0,
        '已退出': 0,
      },
    };
  }
}

// Database management
export async function clearAllData(): Promise<void> {
  // Get all applications and delete them
  try {
    const apps = await getApplicationsByUser('');
    for (const app of apps) {
      await applicationsAPI.delete(app.id);
    }
    schoolsCache = null;
  } catch (error) {
    console.error('Error clearing data:', error);
    throw error;
  }
}

// Seed schools - handled by backend
export async function seedSchoolsIfNeeded(): Promise<void> {
  // No-op - backend handles seeding
}

// Clear schools cache (for refresh)
export function clearSchoolsCache(): void {
  schoolsCache = null;
}
