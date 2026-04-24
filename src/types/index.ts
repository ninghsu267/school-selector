// School Database Type
export interface School {
  id: string;
  name: string;
  type: string;
  band: string;
  tuition: string;
  language: string;
  district: string;
  gender: string;
  network: string;
  instructionMode: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  openStatus: string;      // 开放情况
  transferTime: string;    // 插班时间
  description: string;     // 学校简介
  languagePolicy: string;  // 语言政策
  philosophy: string;      // 办学理念
}

// Application Status Enum (Simplified Chinese)
export type ApplicationStatus =
  | '待提交'
  | '已提交'
  | '待考试'
  | '已考试'
  | '面试中'
  | '已录取'
  | '已拒绝'
  | '已退出';

// Application Tracking Type
export interface Application {
  id: string;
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

// Activity types for News section
export type ActivityType = 'picked' | 'status_updated';

export interface ApplicationActivity {
  id: string;
  applicationId: string;
  schoolName: string;
  activityType: ActivityType;
  oldStatus?: ApplicationStatus;
  newStatus?: ApplicationStatus;
  timestamp: number;
}

// Dashboard Stats
export interface DashboardStats {
  totalTracked: number;
  pendingSubmission: number;
  upcomingEvents: number;
  completed: number;
  statusBreakdown: Record<ApplicationStatus, number>;
}
