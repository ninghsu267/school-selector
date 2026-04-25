import Fastify from 'fastify';
import cors from '@fastify/cors';
import cookie from '@fastify/cookie';
import jwt from '@fastify/jwt';
import authRoutes from '../src/routes/auth';
import schoolsRoutes from '../src/routes/schools';
import applicationsRoutes from '../src/routes/applications';
import dashboardRoutes from '../src/routes/dashboard';

const fastify = Fastify({
  logger: {
    level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  },
});

// Register plugins
fastify.register(cors, {
  origin: process.env.FRONTEND_URL || 'https://school-selector.vercel.app',
  credentials: true,
});

fastify.register(cookie);

fastify.register(jwt, {
  secret: process.env.JWT_SECRET || 'secret',
  cookie: {
    cookieName: 'refresh_token',
    signed: false,
  },
});

// Health check
fastify.get('/health', async () => ({ status: 'ok', timestamp: new Date().toISOString() }));

// Register routes
fastify.register(authRoutes, { prefix: '/api/auth' });
fastify.register(schoolsRoutes, { prefix: '/api/schools' });
fastify.register(applicationsRoutes, { prefix: '/api/applications' });
fastify.register(dashboardRoutes, { prefix: '/api/dashboard' });

export default async function handler(req: any, res: any) {
  await fastify.ready();
  fastify.server.emit('request', req, res);
}
