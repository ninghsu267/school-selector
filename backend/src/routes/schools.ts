import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import prisma from '../utils/db';
import { requireAdmin } from '../middleware/auth';

export default async function schoolsRoutes(fastify: FastifyInstance) {
  // Get all schools
  fastify.get('/', async (request, reply) => {
    const schools = await prisma.school.findMany({
      orderBy: { name: 'asc' },
    });
    return schools;
  });

  // Get school by ID
  fastify.get('/:id', async (request, reply) => {
    const params = z.object({ id: z.string() }).parse(request.params);
    const school = await prisma.school.findUnique({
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
      instructionMode: z.string().optional(),
      address: z.string().optional(),
      phone: z.string().optional(),
      email: z.string().optional(),
      website: z.string().optional(),
      openStatus: z.string().optional(),
      transferTime: z.string().optional(),
      description: z.string().optional(),
      languagePolicy: z.string().optional(),
      philosophy: z.string().optional(),
    })).parse(request.body);

    const result = await prisma.school.createMany({
      data: body,
      skipDuplicates: true,
    });

    return { imported: result.count };
  });

  // Re-seed schools (admin only)
  fastify.post('/refresh', { preHandler: requireAdmin }, async (request, reply) => {
    await prisma.school.deleteMany({});
    return { message: 'Schools cleared. Use /bulk to reimport.' };
  });
}
