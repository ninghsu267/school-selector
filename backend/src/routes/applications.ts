import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import prisma from '../utils/db';
import { requireAuth } from '../middleware/auth';
import { toDBStatus, toClientStatus } from '../utils/statusMapping';

const applicationSchema = z.object({
  schoolId: z.string(),
  schoolName: z.string(),
  status: z.enum(['', '待提交', '已提交', '待考试', '已考试', '面试中', '已录取', '已拒绝', '已退出']).optional(),
  latestUpdateDate: z.string().nullable().optional(),
  applicationMethod: z.string().nullable().optional(),
  openGrades: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
});

export default async function applicationsRoutes(fastify: FastifyInstance) {
  // Get user's applications
  fastify.get('/', { preHandler: requireAuth }, async (request, reply) => {
    const payload = request.user as { userId: string };
    const applications = await prisma.applications.findMany({
      where: { user_id: payload.userId },
      orderBy: { updatedAt: 'desc' },
    });

    // Convert to camelCase for client
    return applications.map((app: any) => ({
      id: app.id,
      userId: app.user_id,
      schoolId: app.school_id,
      schoolName: app.school_name,
      status: toClientStatus(app.status),
      latestUpdateDate: app.latest_update_date,
      applicationMethod: app.application_method,
      openGrades: app.open_grades,
      notes: app.notes,
      createdAt: app.createdAt,
      updatedAt: app.updatedAt,
    }));
  });

  // Get application logs
  fastify.get('/:id/logs', { preHandler: requireAuth }, async (request, reply) => {
    const payload = request.user as { userId: string };
    const params = z.object({ id: z.string() }).parse(request.params);

    // Verify ownership
    const app = await prisma.applications.findFirst({
      where: { id: params.id, user_id: payload.userId },
    });

    if (!app) {
      return reply.status(404).send({ error: 'Application not found' });
    }

    const logs = await prisma.application_logs.findMany({
      where: { application_id: params.id },
      orderBy: { createdAt: 'desc' },
    });

    return logs.map((log: any) => ({
      id: log.id,
      applicationId: log.application_id,
      userId: log.user_id,
      action: log.action,
      fieldName: log.field_name,
      oldValue: log.old_value,
      newValue: log.new_value,
      createdAt: log.createdAt,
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
        status: toDBStatus(body.status || ''),
        latest_update_date: body.latestUpdateDate ? new Date(body.latestUpdateDate) : null,
        application_method: body.applicationMethod,
        open_grades: body.openGrades,
        notes: body.notes,
      },
    });

    // Log creation
    await prisma.application_logs.create({
      data: {
        application_id: application.id,
        user_id: payload.userId,
        action: 'created',
        new_value: body.schoolName,
      },
    });

    // Log initial status if set
    if (body.status) {
      await prisma.application_logs.create({
        data: {
          application_id: application.id,
          user_id: payload.userId,
          action: 'status_changed',
          field_name: 'status',
          old_value: '',
          new_value: body.status,
        },
      });
    }

    // Log other initial fields
    const fieldsToLog = [
      { name: 'applicationMethod', value: body.applicationMethod },
      { name: 'openGrades', value: body.openGrades },
      { name: 'notes', value: body.notes },
      { name: 'latestUpdateDate', value: body.latestUpdateDate },
    ];

    for (const field of fieldsToLog) {
      if (field.value) {
        await prisma.application_logs.create({
          data: {
            application_id: application.id,
            user_id: payload.userId,
            action: 'field_updated',
            field_name: field.name,
            old_value: null,
            new_value: field.value,
          },
        });
      }
    }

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

    // Return in camelCase
    return {
      id: application.id,
      userId: application.user_id,
      schoolId: application.school_id,
      schoolName: application.school_name,
      status: toClientStatus(application.status),
      latestUpdateDate: application.latest_update_date,
      applicationMethod: application.application_method,
      openGrades: application.open_grades,
      notes: application.notes,
      createdAt: application.createdAt,
      updatedAt: application.updatedAt,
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
    const updateData: any = {};

    if (body.schoolId) updateData.school_id = body.schoolId;
    if (body.schoolName) updateData.school_name = body.schoolName;
    if (body.latestUpdateDate !== undefined) updateData.latest_update_date = body.latestUpdateDate ? new Date(body.latestUpdateDate) : null;
    if (body.applicationMethod !== undefined) updateData.application_method = body.applicationMethod || null;
    if (body.openGrades !== undefined) updateData.open_grades = body.openGrades || null;
    if (body.notes !== undefined) updateData.notes = body.notes || null;
    if (body.status !== undefined) updateData.status = toDBStatus(body.status);

    const application = await prisma.applications.update({
      where: { id: params.id },
      data: updateData,
    });

    // Log status change
    if (body.status !== undefined && oldStatus !== toDBStatus(body.status)) {
      await prisma.application_logs.create({
        data: {
          application_id: application.id,
          user_id: payload.userId,
          action: 'status_changed',
          field_name: 'status',
          old_value: toClientStatus(oldStatus),
          new_value: body.status,
        },
      });

      // Track status change activity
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

    // Log field updates
    const fieldMappings = [
      { key: 'applicationMethod', dbField: 'application_method', name: 'applicationMethod' },
      { key: 'openGrades', dbField: 'open_grades', name: 'openGrades' },
      { key: 'notes', dbField: 'notes', name: 'notes' },
      { key: 'latestUpdateDate', dbField: 'latest_update_date', name: 'latestUpdateDate' },
    ];

    for (const mapping of fieldMappings) {
      const newValue = body[mapping.key as keyof typeof body];
      if (newValue !== undefined) {
        const oldValue = existing[mapping.dbField as keyof typeof existing];
        if (oldValue !== newValue) {
          const oldValueStr = oldValue instanceof Date
            ? oldValue.toISOString().split('T')[0]
            : (oldValue || '');
          await prisma.application_logs.create({
            data: {
              application_id: application.id,
              user_id: payload.userId,
              action: 'field_updated',
              field_name: mapping.name,
              old_value: oldValueStr,
              new_value: newValue || '',
            },
          });
        }
      }
    }

    // Return in camelCase
    return {
      id: application.id,
      userId: application.user_id,
      schoolId: application.school_id,
      schoolName: application.school_name,
      status: toClientStatus(application.status),
      latestUpdateDate: application.latest_update_date,
      applicationMethod: application.application_method,
      openGrades: application.open_grades,
      notes: application.notes,
      createdAt: application.createdAt,
      updatedAt: application.updatedAt,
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

    // Log deletion before deleting
    await prisma.application_logs.create({
      data: {
        application_id: application.id,
        user_id: payload.userId,
        action: 'deleted',
        old_value: application.school_name,
      },
    });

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
