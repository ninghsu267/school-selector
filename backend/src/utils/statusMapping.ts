import { ApplicationStatus } from '@prisma/client';

export const STATUS_MAPPING = {
  '待提交': 'PENDING_SUBMISSION',
  '已提交': 'SUBMITTED',
  '待考试': 'PENDING_EXAM',
  '已考试': 'EXAM_COMPLETED',
  '面试中': 'INTERVIEWING',
  '已录取': 'ACCEPTED',
  '已拒绝': 'REJECTED',
  '已退出': 'WITHDRAWN',
} as const;

export const STATUS_MAPPING_REVERSE = {
  'PENDING_SUBMISSION': '待提交',
  'SUBMITTED': '已提交',
  'PENDING_EXAM': '待考试',
  'EXAM_COMPLETED': '已考试',
  'INTERVIEWING': '面试中',
  'ACCEPTED': '已录取',
  'REJECTED': '已拒绝',
  'WITHDRAWN': '已退出',
} as const;

export function toDBStatus(status: string): ApplicationStatus {
  return STATUS_MAPPING[status as keyof typeof STATUS_MAPPING] as ApplicationStatus;
}

export function toClientStatus(status: ApplicationStatus): string {
  return STATUS_MAPPING_REVERSE[status];
}
