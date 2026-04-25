import 'dotenv/config';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import cookie from '@fastify/cookie';
import jwt from '@fastify/jwt';
import { PrismaClient } from '@prisma/client';

// Singleton Prisma client for serverless
const globalForPrisma = global as unknown as { prisma: PrismaClient };
const prisma = globalForPrisma.prisma || new PrismaClient();
if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

// Auth utilities
import bcrypt from 'bcryptjs';

// Status mapping
const STATUS_MAPPING: Record<string, string> = {
  '待提交': 'PENDING_SUBMISSION',
  '已提交': 'SUBMITTED',
  '待考试': 'PENDING_EXAM',
  '已考试': 'EXAM_COMPLETED',
  '面试中': 'INTERVIEWING',
  '已录取': 'ACCEPTED',
  '已拒绝': 'REJECTED',
  '已退出': 'WITHDRAWN',
};

const STATUS_MAPPING_REVERSE: Record<string, string> = {
  'PENDING_SUBMISSION': '待提交',
  'SUBMITTED': '已提交',
  'PENDING_EXAM': '待考试',
  'EXAM_COMPLETED': '已考试',
  'INTERVIEWING': '面试中',
  'ACCEPTED': '已录取',
  'REJECTED': '已拒绝',
  'WITHDRAWN': '已退出',
};

function toDBStatus(status: string): string {
  return STATUS_MAPPING[status] || 'PENDING_SUBMISSION';
}

function toClientStatus(status: string): string {
  return STATUS_MAPPING_REVERSE[status] || '待提交';
}

// Create inline routes
async function authRoutes(fastify: any) {
  // Register
  fastify.post('/register', async (request: any, reply: any) => {
    const { email, password } = request.body;

    if (!email || !password) {
      return reply.status(400).send({ error: 'Email and password required' });
    }

    const existingUser = await prisma.users.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (existingUser) {
      return reply.status(400).send({ error: '该邮箱已被注册' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.users.create({
      data: {
        email: email.toLowerCase(),
        passwordHash,
        role: 'user',
        isActive: true,
        updatedAt: new Date(),
      },
    });

    const accessToken = fastify.jwt.sign(
      { userId: user.id, email: user.email, role: user.role },
      { expiresIn: '15m' }
    );

    const refreshToken = fastify.jwt.sign(
      { userId: user.id, email: user.email, role: user.role },
      { expiresIn: '7d' }
    );

    reply.setCookie('refresh_token', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60,
    });

    return { accessToken, user: { id: user.id, email: user.email, role: user.role } };
  });

  // Login
  fastify.post('/login', async (request: any, reply: any) => {
    const { email, password } = request.body;

    const user = await prisma.users.findUnique({
      where: { email: email?.toLowerCase() },
    });

    if (!user || !user.isActive) {
      return reply.status(401).send({ error: '邮箱或密码错误' });
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      return reply.status(401).send({ error: '邮箱或密码错误' });
    }

    await prisma.users.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const accessToken = fastify.jwt.sign(
      { userId: user.id, email: user.email, role: user.role },
      { expiresIn: '15m' }
    );

    const refreshToken = fastify.jwt.sign(
      { userId: user.id, email: user.email, role: user.role },
      { expiresIn: '7d' }
    );

    reply.setCookie('refresh_token', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60,
    });

    return { accessToken, user: { id: user.id, email: user.email, role: user.role } };
  });

  // Refresh token
  fastify.post('/refresh', async (request: any, reply: any) => {
    const refreshToken = request.cookies.refresh_token;

    if (!refreshToken) {
      return reply.status(401).send({ error: 'No refresh token' });
    }

    try {
      const decoded = await fastify.jwt.verify(refreshToken);
      const user = await prisma.users.findUnique({ where: { id: (decoded as any).userId } });

      if (!user || !user.isActive) {
        return reply.status(401).send({ error: 'User not found or inactive' });
      }

      const accessToken = fastify.jwt.sign(
        { userId: user.id, email: user.email, role: user.role },
        { expiresIn: '15m' }
      );

      return { accessToken };
    } catch (err) {
      return reply.status(401).send({ error: 'Invalid refresh token' });
    }
  });

  // Get current user
  fastify.get('/me', async (request: any, reply: any) => {
    try {
      await request.jwtVerify();
      const payload = request.user as { userId: string };

      const user = await prisma.users.findUnique({
        where: { id: payload.userId },
        select: { id: true, email: true, role: true, createdAt: true },
      });

      if (!user) {
        return reply.status(404).send({ error: 'User not found' });
      }

      return user;
    } catch (err) {
      return reply.status(401).send({ error: 'Unauthorized' });
    }
  });

  // Logout
  fastify.post('/logout', async (request: any, reply: any) => {
    reply.clearCookie('refresh_token', { path: '/' });
    return { message: 'Logged out successfully' };
  });
}

async function schoolsRoutes(fastify: any) {
  // Get all schools
  fastify.get('/', async (request: any, reply: any) => {
    const schools = await prisma.schools.findMany({
      orderBy: { name: 'asc' },
    });
    return schools;
  });

  // Get school by ID
  fastify.get('/:id', async (request: any, reply: any) => {
    const { id } = request.params;
    const school = await prisma.schools.findUnique({
      where: { id },
    });

    if (!school) {
      return reply.status(404).send({ error: 'School not found' });
    }

    return school;
  });

  // Bulk import (admin only)
  fastify.post('/bulk', async (request: any, reply: any) => {
    try {
      await request.jwtVerify();
      const payload = request.user as { role: string };
      if (payload.role !== 'admin') {
        return reply.status(403).send({ error: 'Admin access required' });
      }
    } catch (err) {
      return reply.status(401).send({ error: 'Unauthorized' });
    }

    const schoolsInput = request.body;
    const schools = schoolsInput.map((s: any) => ({ ...s, updatedAt: new Date() }));
    const result = await prisma.schools.createMany({
      data: schools,
      skipDuplicates: true,
    });

    return { imported: result.count };
  });
}

async function applicationsRoutes(fastify: any) {
  // Get user's applications
  fastify.get('/', async (request: any, reply: any) => {
    try {
      await request.jwtVerify();
      const payload = request.user as { userId: string };

      const applications = await prisma.applications.findMany({
        where: { user_id: payload.userId },
        orderBy: { updatedAt: 'desc' },
      });

      return applications.map((app: any) => ({
        ...app,
        status: toClientStatus(app.status),
      }));
    } catch (err) {
      return reply.status(401).send({ error: 'Unauthorized' });
    }
  });

  // Create application
  fastify.post('/', async (request: any, reply: any) => {
    try {
      await request.jwtVerify();
      const payload = request.user as { userId: string };
      const body = request.body;

      const existing = await prisma.applications.findUnique({
        where: {
          user_id_school_id: {
            user_id: payload.userId,
            school_id: body.schoolId,
          },
        },
      });

      if (existing) {
        return reply.status(400).send({ error: 'Application already exists' });
      }

      const application = await prisma.applications.create({
        data: {
          user_id: payload.userId,
          school_id: body.schoolId,
          school_name: body.schoolName,
          status: toDBStatus(body.status || '待提交'),
          submit_date: body.submitDate ? new Date(body.submitDate) : null,
          exam_date: body.examDate ? new Date(body.examDate) : null,
          interview_date: body.interviewDate ? new Date(body.interviewDate) : null,
          application_method: body.applicationMethod,
          open_grades: body.openGrades,
          notes: body.notes,
        },
      });

      await prisma.application_activities.create({
        data: {
          application_id: application.id,
          user_id: payload.userId,
          school_name: body.schoolName,
          activity_type: 'picked',
          new_status: application.status,
        },
      });

      return {
        ...application,
        status: toClientStatus(application.status),
      };
    } catch (err) {
      return reply.status(401).send({ error: 'Unauthorized' });
    }
  });

  // Update application
  fastify.put('/:id', async (request: any, reply: any) => {
    try {
      await request.jwtVerify();
      const payload = request.user as { userId: string };
      const { id } = request.params;
      const body = request.body;

      const existing = await prisma.applications.findFirst({
        where: { id, user_id: payload.userId },
      });

      if (!existing) {
        return reply.status(404).send({ error: 'Application not found' });
      }

      const oldStatus = existing.status;
      const updateData: any = {};

      if (body.schoolId) updateData.school_id = body.schoolId;
      if (body.schoolName) updateData.school_name = body.schoolName;
      if (body.submitDate !== undefined) updateData.submit_date = body.submitDate ? new Date(body.submitDate) : null;
      if (body.examDate !== undefined) updateData.exam_date = body.examDate ? new Date(body.examDate) : null;
      if (body.interviewDate !== undefined) updateData.interview_date = body.interviewDate ? new Date(body.interviewDate) : null;
      if (body.applicationMethod) updateData.application_method = body.applicationMethod;
      if (body.openGrades) updateData.open_grades = body.openGrades;
      if (body.notes) updateData.notes = body.notes;
      if (body.status) updateData.status = toDBStatus(body.status);

      const application = await prisma.applications.update({
        where: { id },
        data: updateData,
      });

      if (body.status && oldStatus !== toDBStatus(body.status)) {
        await prisma.application_activities.create({
          data: {
            application_id: application.id,
            user_id: payload.userId,
            school_name: application.school_name,
            activity_type: 'status_updated',
            old_status: oldStatus,
            new_status: application.status,
          },
        });
      }

      return {
        ...application,
        status: toClientStatus(application.status),
      };
    } catch (err) {
      return reply.status(401).send({ error: 'Unauthorized' });
    }
  });

  // Delete application
  fastify.delete('/:id', async (request: any, reply: any) => {
    try {
      await request.jwtVerify();
      const payload = request.user as { userId: string };
      const { id } = request.params;

      const application = await prisma.applications.findFirst({
        where: { id, user_id: payload.userId },
      });

      if (!application) {
        return reply.status(404).send({ error: 'Application not found' });
      }

      await prisma.applications.delete({ where: { id } });

      return { message: 'Application deleted' };
    } catch (err) {
      return reply.status(401).send({ error: 'Unauthorized' });
    }
  });
}

async function dashboardRoutes(fastify: any) {
  // Get dashboard stats
  fastify.get('/stats', async (request: any, reply: any) => {
    try {
      await request.jwtVerify();
      const payload = request.user as { userId: string };

      const applications = await prisma.applications.findMany({
        where: { user_id: payload.userId },
      });

      const statusBreakdown: Record<string, number> = {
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
        const clientStatus = toClientStatus(app.status);
        statusBreakdown[clientStatus]++;

        if (clientStatus === '待提交') {
          pendingSubmission++;
        }

        if (app.exam_date && app.exam_date >= now && app.exam_date <= weekFromNow) {
          upcomingEvents++;
        }
        if (app.interview_date && app.interview_date >= now && app.interview_date <= weekFromNow) {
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
    } catch (err) {
      return reply.status(401).send({ error: 'Unauthorized' });
    }
  });
}

// Create Fastify app
let app: any = null;
let appReady = false;

async function getApp() {
  if (app && appReady) return app;

  app = Fastify({
    logger: false,
  });

  // Register plugins
  await app.register(cors, {
    origin: process.env.FRONTEND_URL || 'https://school-selector-five.vercel.app',
    credentials: true,
  });

  await app.register(cookie);

  await app.register(jwt, {
    secret: process.env.JWT_SECRET || 'secret',
    cookie: {
      cookieName: 'refresh_token',
      signed: false,
    },
  });

  // Health check
  app.get('/health', async () => ({ status: 'ok', timestamp: new Date().toISOString() }));

  // Register routes
  await app.register(authRoutes, { prefix: '/api/auth' });
  await app.register(schoolsRoutes, { prefix: '/api/schools' });
  await app.register(applicationsRoutes, { prefix: '/api/applications' });
  await app.register(dashboardRoutes, { prefix: '/api/dashboard' });

  await app.ready();
  appReady = true;

  return app;
}

// For Vercel serverless
export default async function handler(req: any, res: any) {
  try {
    const fastify = await getApp();
    fastify.server.emit('request', req, res);
  } catch (error: any) {
    console.error('Handler error:', error);
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
}
