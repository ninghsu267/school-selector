import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import prisma from '../utils/db';
import { hashPassword, verifyPassword, validatePassword } from '../utils/auth';

const registerSchema = z.object({
  email: z.string().email('无效的邮箱地址'),
  password: z.string().min(6, '密码至少需要6个字符'),
});

const loginSchema = z.object({
  email: z.string().email('无效的邮箱地址'),
  password: z.string(),
});

export default async function authRoutes(fastify: FastifyInstance) {
  // Register
  fastify.post('/register', async (request, reply) => {
    const body = registerSchema.parse(request.body);

    // Validate password
    const validation = validatePassword(body.password);
    if (!validation.valid) {
      return reply.status(400).send({ error: validation.errors.join(', ') });
    }

    // Check if user exists
    const existingUser = await prisma.users.findUnique({
      where: { email: body.email.toLowerCase() },
    });

    if (existingUser) {
      return reply.status(400).send({ error: '该邮箱已被注册' });
    }

    // Create user
    const passwordHash = await hashPassword(body.password);
    const user = await prisma.users.create({
      data: {
        email: body.email.toLowerCase(),
        passwordHash,
        role: 'user',
        isActive: true,
        updatedAt: new Date(),
      },
    });

    // Generate tokens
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
      maxAge: 7 * 24 * 60 * 60, // 7 days
    });

    return {
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
      },
    };
  });

  // Login
  fastify.post('/login', async (request, reply) => {
    const body = loginSchema.parse(request.body);

    // Find user
    const user = await prisma.users.findUnique({
      where: { email: body.email.toLowerCase() },
    });

    if (!user || !user.isActive) {
      return reply.status(401).send({ error: '邮箱或密码错误' });
    }

    // Verify password
    const isValid = await verifyPassword(body.password, user.passwordHash);
    if (!isValid) {
      return reply.status(401).send({ error: '邮箱或密码错误' });
    }

    // Update last login
    await prisma.users.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    // Generate tokens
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

    return {
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
      },
    };
  });

  // Refresh token
  fastify.post('/refresh', async (request, reply) => {
    const refreshToken = request.cookies.refresh_token;

    if (!refreshToken) {
      return reply.status(401).send({ error: 'No refresh token' });
    }

    try {
      const decoded = await fastify.jwt.verify(refreshToken) as { userId: string; email: string; role: string };
      const user = await prisma.users.findUnique({ where: { id: decoded.userId } });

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
  fastify.get('/me', async (request, reply) => {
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
  fastify.post('/logout', async (request, reply) => {
    reply.clearCookie('refresh_token', { path: '/' });
    return { message: 'Logged out successfully' };
  });
}
