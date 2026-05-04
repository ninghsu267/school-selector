import Fastify from 'fastify';
import cors from '@fastify/cors';
import cookie from '@fastify/cookie';
import jwt from '@fastify/jwt';
import dotenv from 'dotenv';
import authRoutes from './routes/auth';
import schoolsRoutes from './routes/schools';
import applicationsRoutes from './routes/applications';
import dashboardRoutes from './routes/dashboard';

dotenv.config();

const fastify = Fastify({
  logger: {
    level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  },
});

// Register plugins
fastify.register(cors, {
  origin: [
    'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:5175',
    process.env.FRONTEND_URL
  ].filter(Boolean),
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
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

// Start server
const start = async () => {
  try {
    const port = parseInt(process.env.PORT || '3001', 10);
    await fastify.listen({ port, host: '0.0.0.0' });
    console.log(`Server running on port ${port}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
