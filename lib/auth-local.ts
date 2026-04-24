import bcrypt from 'bcryptjs';

// Simple JWT-like token for local development
// In production, this would use proper JWT signing with a secret

export interface JWTPayload {
  userId: string;
  email: string;
  role: 'admin' | 'user';
  exp?: number;
}

export function signToken(payload: JWTPayload): string {
  const exp = Date.now() + 7 * 24 * 60 * 60 * 1000; // 7 days
  const data = { ...payload, exp };
  // Use base64 encoding for browser compatibility
  return btoa(JSON.stringify(data));
}

export function verifyToken(token: string): JWTPayload | null {
  try {
    const data = JSON.parse(atob(token));
    if (data.exp && data.exp < Date.now()) {
      return null;
    }
    return data as JWTPayload;
  } catch {
    return null;
  }
}

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// Password validation
export function validatePassword(password: string): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (password.length < 6) {
    errors.push('密码至少需要6个字符');
  }
  if (!/[A-Z]/.test(password)) {
    errors.push('密码需要包含至少一个大写字母');
  }
  if (!/[a-z]/.test(password)) {
    errors.push('密码需要包含至少一个小写字母');
  }
  if (!/[0-9]/.test(password)) {
    errors.push('密码需要包含至少一个数字');
  }
  if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    errors.push('密码需要包含至少一个特殊字符');
  }

  return { valid: errors.length === 0, errors };
}

export const DEFAULT_PASSWORD = 'hk2026!';
