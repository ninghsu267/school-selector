import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import prisma from '../utils/db';
import { requireAuth } from '../middleware/auth';
import { toDBStatus, toClientStatus } from '../utils/statusMapping';

const applicationSchema = z.object({
  schoolId: z.string(),
  schoolName: z.string(),
  status: z.enum(['待提交', '已提交', '待考试', '已考试', '面试中', '已录取', '已拒绝', '已退出']).optional(),
  submitDate: z.string().nullable().optional(),
  examDate: z.string().nullable().optional(),
  interviewDate: z.string().nullable().optional(),
  applicationMethod: z.string().optional(),
  openGrades: z.string().optional(),
  notes: z.string().optional(),
});

export default async function applicationsRoutes(fastify: FastifyInstance) {
  // Get user's applications
  fastify.get('/', { preHandler: requireAuth }, async (request, reply) => {
    const payload = request.user as { userId: string };
    const applications = await prisma.application.findMany({
      where: { userId: payload.userId },
      orderBy: { updatedAt: 'desc' },
    });

    // Convert status back to Chinese for client
    return applications.map(app => ({
      ...app,
      status: toClientStatus(app.status),
    }));
  });

  // Create application
  fastify.post('/', { preHandler: requireAuth }, async (request, reply) => {
    const payload = request.user as { userId: string };
    const body = applicationSchema.parse(request.body);

    // Check if application already exists
    const existing = await prisma.application.findUnique({
      where: {
        userId_schoolId: {
          userId: payload.userId,
          schoolId: body.schoolId,
        },
      },
    });

    if (existing) {
      return reply.status(400).send({ error: 'Application already exists for this school' });
    }

    const application = await prisma.application.create({
      data: {
        userId: payload.userId,
        schoolId: body.schoolId,
        schoolName: body.schoolName,
        status: toDBStatus(body.status || '待提交'),
        submitDate: body.submitDate ? new Date(body.submitDate) : null,
        examDate: body.examDate ? new Date(body.examDate) : null,
        interviewDate: body.interviewDate ? new Date(body.interviewDate) : null,
        applicationMethod: body.applicationMethod,
        openGrades: body.openGrades,
        notes: body.notes,
      },
    });

    // Track activity
    await prisma.applicationActivity.create({
      data: {
        applicationId: application.id,
        userId: payload.userId,
        schoolName: body.schoolName,
        activityType: 'picked',
        newStatus: application.status,
      },
    });

    return {
      ...application,
      status: toClientStatus(application.status),
    };
  });

  // Update application
  fastify.put('/:id', { preHandler: requireAuth }, async (request, reply) => {
    const payload = request.user as { userId: string };
    const params = z.object({ id: z.string() }).parse(request.params);
    const body = applicationSchema.partial().parse(request.body);

    // Check ownership
    const existing = await prisma.application.findFirst({
      where: { id: params.id, userId: payload.userId },
    });

    if (!existing) {
      return reply.status(404).send({ error: 'Application not found' });
    }

    const oldStatus = existing.status;
    const updateData: any = {
      ...body,
      submitDate: body.submitDate ? new Date(body.submitDate) : undefined,
      examDate: body.examDate ? new Date(body.examDate) : undefined,
      interviewDate: body.interviewDate ? new Date(body.interviewDate) : undefined,
    };

    if (body.status) {
      updateData.status = toDBStatus(body.status);
    }

    const application = await prisma.application.update({
      where: { id: params.id },
      data: updateData,
    });

    // Track status change
    if (body.status && oldStatus !== toDBStatus(body.status)) {
      await prisma.applicationActivity.create({
        data: {
          applicationId: application.id,
          userId: payload.userId,
          schoolName: application.schoolName,
          activityType: 'status_updated',
          oldStatus: oldStatus,
          newStatus: application.status,
        },
      });
    }

    return {
      ...application,
      status: toClientStatus(application.status),
    };
  });

  // Delete application
  fastify.delete('/:id', { preHandler: requireAuth }, async (request, reply) => {
    const payload = request.user as { userId: string };
    const params = z.object({ id: z.string() }).parse(request.params);

    const application = await prisma.application.findFirst({
      where: { id: params.id, userId: payload.userId },
    });

    if (!application) {
      return reply.status(404).send({ error: 'Application not found' });
    }

    await prisma.application.delete({ where: { id: params.id } });

    return { message: 'Application deleted' };
  });

  // Export applications
  fastify.get('/export', { preHandler: requireAuth }, async (request, reply) => {
    const payload = request.user as { userId: string };
    const applications = await prisma.application.findMany({
      where: { userId: payload.userId },
      orderBy: { updatedAt: 'desc' },
    });

    return reply
      .header('Content-Type', 'application/json')
      .header('Content-Disposition', 'attachment; filename="applications.json"')
      .send(applications);
  });
}
