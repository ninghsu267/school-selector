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
      '': 0,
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
    const terminalStatuses = ['ACCEPTED', 'REJECTED', 'WITHDRAWN'];

    for (const app of applications) {
      const clientStatus = toClientStatus(app.status);
      statusBreakdown[clientStatus] = (statusBreakdown[clientStatus] || 0) + 1;

      if (clientStatus === '待提交') {
        pendingSubmission++;
      }

      // Count upcoming events: latest_update_date within next 7 days and not terminal status
      if (app.latest_update_date && app.latest_update_date >= now && app.latest_update_date <= weekFromNow) {
        if (!terminalStatuses.includes(app.status || '')) {
          upcomingEvents++;
        }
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
