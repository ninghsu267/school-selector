import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import prisma from '../utils/db';
import { requireAdmin } from '../middleware/auth';

export default async function schoolsRoutes(fastify: FastifyInstance) {
  // Get all schools
  fastify.get('/', async (request, reply) => {
    const schools = await prisma.schools.findMany({
      orderBy: { name: 'asc' },
    });
    return schools;
  });

  // Get school by ID
  fastify.get('/:id', async (request, reply) => {
    const params = z.object({ id: z.string() }).parse(request.params);
    const school = await prisma.schools.findUnique({
      where: { id: params.id },
    });

    if (!school) {
      return reply.status(404).send({ error: 'School not found' });
    }

    return school;
  });

  // Bulk import (admin only)
  fastify.post('/bulk', { preHandler: requireAdmin }, async (request, reply) => {
    const body = z.array(z.object({
      id: z.string(),
      name: z.string(),
      type: z.string().optional(),
      band: z.string().optional(),
      tuition: z.string().optional(),
      language: z.string().optional(),
      district: z.string().optional(),
      gender: z.string().optional(),
      instruction_mode: z.string().optional(),
      address: z.string().optional(),
      phone: z.string().optional(),
      email: z.string().optional(),
      website: z.string().optional(),
      open_status: z.string().optional(),
      transfer_time: z.string().optional(),
      description: z.string().optional(),
      language_policy: z.string().optional(),
      philosophy: z.string().optional(),
    })).parse(request.body);

    const schools = body.map(school => ({
      ...school,
      updatedAt: new Date(),
    }));

    const result = await prisma.schools.createMany({
      data: schools,
      skipDuplicates: true,
    });

    return { imported: result.count };
  });

  // Re-seed schools (admin only)
  fastify.post('/refresh', { preHandler: requireAdmin }, async (request, reply) => {
    await prisma.schools.deleteMany({});
    return { message: 'Schools cleared. Use /bulk to reimport.' };
  });
}
