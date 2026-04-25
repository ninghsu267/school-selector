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
    const applications = await prisma.applications.findMany({
      where: { user_id: payload.userId },
      orderBy: { updatedAt: 'desc' },
    });

    // Convert status back to Chinese for client
    return applications.map((app: any) => ({
      ...app,
      status: toClientStatus(app.status),
    }));
  });

  // Create application
  fastify.post('/', { preHandler: requireAuth }, async (request, reply) => {
    const payload = request.user as { userId: string };
    const body = applicationSchema.parse(request.body);

    // Check if application already exists
    const existing = await prisma.applications.findUnique({
      where: {
        user_id_school_id: {
          user_id: payload.userId,
          school_id: body.schoolId,
        },
      },
    });

    if (existing) {
      return reply.status(400).send({ error: 'Application already exists for this school' });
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
        updatedAt: new Date(),
      },
    });

    // Track activity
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
  });

  // Update application
  fastify.put('/:id', { preHandler: requireAuth }, async (request, reply) => {
    const payload = request.user as { userId: string };
    const params = z.object({ id: z.string() }).parse(request.params);
    const body = applicationSchema.partial().parse(request.body);

    // Check ownership
    const existing = await prisma.applications.findFirst({
      where: { id: params.id, user_id: payload.userId },
    });

    if (!existing) {
      return reply.status(404).send({ error: 'Application not found' });
    }

    const oldStatus = existing.status;
    const updateData: any = {
      updatedAt: new Date(),
    };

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
      where: { id: params.id },
      data: updateData,
    });

    // Track status change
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
  });

  // Delete application
  fastify.delete('/:id', { preHandler: requireAuth }, async (request, reply) => {
    const payload = request.user as { userId: string };
    const params = z.object({ id: z.string() }).parse(request.params);

    const application = await prisma.applications.findFirst({
      where: { id: params.id, user_id: payload.userId },
    });

    if (!application) {
      return reply.status(404).send({ error: 'Application not found' });
    }

    await prisma.applications.delete({ where: { id: params.id } });

    return { message: 'Application deleted' };
  });

  // Export applications
  fastify.get('/export', { preHandler: requireAuth }, async (request, reply) => {
    const payload = request.user as { userId: string };
    const applications = await prisma.applications.findMany({
      where: { user_id: payload.userId },
      orderBy: { updatedAt: 'desc' },
    });

    return reply
      .header('Content-Type', 'application/json')
      .header('Content-Disposition', 'attachment; filename="applications.json"')
      .send(applications);
  });
}
