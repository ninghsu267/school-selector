import bcrypt from 'bcryptjs';
import { FastifyRequest } from 'fastify';

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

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

export interface JWTPayload {
  userId: string;
  email: string;
  role: string;
}

declare module 'fastify' {
  interface FastifyRequest {
    user?: JWTPayload;
  }
}

export async function authenticate(request: FastifyRequest): Promise<JWTPayload> {
  try {
    await request.jwtVerify();
    return request.user as JWTPayload;
  } catch (err) {
    throw request.unauthorized('Invalid token');
  }
}
