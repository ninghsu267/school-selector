import { FastifyInstance } from 'fastify';
import prisma from '../utils/db';
import { requireAuth } from '../middleware/auth';
import { toClientStatus } from '../utils/statusMapping';

export default async function dashboardRoutes(fastify: FastifyInstance) {
  // Get dashboard stats
  fastify.get('/stats', { preHandler: requireAuth }, async (request, reply) => {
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
  });
}
