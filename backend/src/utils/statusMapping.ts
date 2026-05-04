import { ApplicationStatus } from '@prisma/client';

export const STATUS_MAPPING = {
  '': null,
  '待提交': 'PENDING_SUBMISSION',
  '已提交': 'SUBMITTED',
  '待考试': 'PENDING_EXAM',
  '已考试': 'EXAM_COMPLETED',
  '面试中': 'INTERVIEWING',
  '已录取': 'ACCEPTED',
  '已拒绝': 'REJECTED',
  '已退出': 'WITHDRAWN',
} as const;

export const STATUS_MAPPING_REVERSE: Record<string, string> = {
  'PENDING_SUBMISSION': '待提交',
  'SUBMITTED': '已提交',
  'PENDING_EXAM': '待考试',
  'EXAM_COMPLETED': '已考试',
  'INTERVIEWING': '面试中',
  'ACCEPTED': '已录取',
  'REJECTED': '已拒绝',
  'WITHDRAWN': '已退出',
};

export function toDBStatus(status: string): ApplicationStatus | null {
  const mapped = STATUS_MAPPING[status as keyof typeof STATUS_MAPPING];
  return mapped as ApplicationStatus | null;
}

export function toClientStatus(status: ApplicationStatus | null): string {
  if (!status) return '';
  return STATUS_MAPPING_REVERSE[status] || '';
}
