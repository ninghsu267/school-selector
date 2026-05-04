import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { ApplicationStatus } from "../types";

// Classname merger
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Generate unique ID
export function generateId(): string {
  return crypto.randomUUID();
}

// Format date to zh-CN locale
export function formatDate(date: string | null | undefined): string {
  if (!date) return '-';
  const d = new Date(date);
  return d.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
}

// Format timestamp to zh-CN locale
export function formatDateTime(timestamp: number): string {
  const d = new Date(timestamp);
  return d.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// Get status color class
export function getStatusColor(status: ApplicationStatus): string {
  const colors: Record<ApplicationStatus, string> = {
    '': 'bg-gray-50 text-gray-400 border-gray-200',
    '待提交': 'bg-gray-100 text-gray-800 border-gray-200',
    '已提交': 'bg-teal-100 text-teal-800 border-teal-200',
    '待考试': 'bg-yellow-100 text-yellow-800 border-yellow-200',
    '已考试': 'bg-orange-100 text-orange-800 border-orange-200',
    '面试中': 'bg-purple-100 text-purple-800 border-purple-200',
    '已录取': 'bg-green-100 text-green-800 border-green-200',
    '已拒绝': 'bg-red-100 text-red-800 border-red-200',
    '已退出': 'bg-gray-100 text-gray-500 border-gray-200',
  };
  return colors[status] || 'bg-gray-50 text-gray-400 border-gray-200';
}

// Get band color based on prefix
export function getBandColor(band: string): string {
  const prefix = band.charAt(0).toUpperCase();
  const colors: Record<string, string> = {
    'A': 'bg-red-100 text-red-800 border-red-200',
    'B': 'bg-orange-100 text-orange-800 border-orange-200',
    'C': 'bg-yellow-100 text-yellow-800 border-yellow-200',
    'D': 'bg-green-100 text-green-800 border-green-200',
    'E': 'bg-teal-100 text-teal-800 border-teal-200',
    'F': 'bg-cyan-100 text-cyan-800 border-cyan-200',
    'G': 'bg-blue-100 text-blue-800 border-blue-200',
    'H': 'bg-indigo-100 text-indigo-800 border-indigo-200',
    'I': 'bg-violet-100 text-violet-800 border-violet-200',
    'J': 'bg-purple-100 text-purple-800 border-purple-200',
    'K': 'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-200',
    'L': 'bg-pink-100 text-pink-800 border-pink-200',
    'M': 'bg-rose-100 text-rose-800 border-rose-200',
    'N': 'bg-gray-100 text-gray-800 border-gray-200',
    'O': 'bg-gray-100 text-gray-800 border-gray-200',
    'P': 'bg-gray-100 text-gray-800 border-gray-200',
    'Q': 'bg-gray-100 text-gray-800 border-gray-200',
    'R': 'bg-gray-100 text-gray-800 border-gray-200',
    'S': 'bg-gray-100 text-gray-800 border-gray-200',
    'T': 'bg-gray-100 text-gray-800 border-gray-200',
    'U': 'bg-gray-100 text-gray-800 border-gray-200',
    'V': 'bg-gray-100 text-gray-800 border-gray-200',
    'W': 'bg-gray-100 text-gray-800 border-gray-200',
    'X': 'bg-gray-100 text-gray-800 border-gray-200',
    'Y': 'bg-gray-100 text-gray-800 border-gray-200',
    'Z': 'bg-gray-100 text-gray-800 border-gray-200',
  };
  return colors[prefix] || 'bg-gray-100 text-gray-800 border-gray-200';
}

// Constants
export const APPLICATION_STATUSES: ApplicationStatus[] = [
  '',
  '待提交',
  '已提交',
  '待考试',
  '已考试',
  '面试中',
  '已录取',
  '已拒绝',
  '已退出',
];

export const BANDS = [
  '1A',
  '1B',
  '1C',
  '2A',
  '2B',
  '2C',
  '3A',
  '3B',
  '3C',
];

export const SCHOOL_TYPES = [
  '官立',
  '津贴',
  '直资',
  '私立',
  '国际',
];

export const LANGUAGES = [
  '中文',
  '英文',
  '中英文',
  '普教中',
  '普粤',
  '国语',
];

export const DISTRICTS = [
  '中西区',
  '湾仔区',
  '东区',
  '南区',
  '油尖旺区',
  '深水埗区',
  '九龙城区',
  '黄大仙区',
  '观塘区',
  '北区',
  '大埔区',
  '沙田区',
  '西贡区',
  '荃湾区',
  '屯门区',
  '元朗区',
  '葵青区',
  '离岛区',
];

export const GENDERS = [
  '男校',
  '女校',
  '男女校',
];

export const INSTRUCTION_MODES = [
  '全日制',
  '半日制',
  '弹性上课时间',
];

export const NETWORKS = [
  '直接资助计划',
  '私立独立计划',
  '国际文凭组织',
  '剑桥国际考试',
  '其他',
];

export const APPLICATION_METHODS = [
  '自行分配学位',
  '中央派位',
  '叩门',
  '直接申请',
  '推荐',
];
