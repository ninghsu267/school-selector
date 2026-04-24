# User Management System Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement a multi-user authentication and management system with role-based access control, user isolation, and serverless backend for internet deployment.

**Architecture:** Frontend React app communicates with Vercel serverless functions which connect to PostgreSQL. JWT tokens stored in HTTP-only cookies provide authentication. Applications are isolated by user_id in the database.

**Tech Stack:** React, TypeScript, Vite, Ant Design, Vercel Serverless Functions, PostgreSQL, bcryptjs, jsonwebtoken

---

## Prerequisites

- PostgreSQL installed locally (or Docker)
- Node.js 18+
- Vercel CLI (for deployment)

---

## Chunk 1: Database Setup

### Task 1.1: Install Dependencies

**Files:**
- Modify: `package.json`

- [ ] **Step 1: Install backend dependencies**

```bash
cd /Users/cipher/Documents/02\ Personal/冬冬转校/school-selector
pnpm add bcryptjs jsonwebtoken @vercel/postgres cookie
pnpm add -D @types/bcryptjs @types/jsonwebtoken @types/cookie
```

- [ ] **Step 2: Verify installation**

Run: `cat package.json | grep -A 20 '"dependencies"'`
Expected: bcryptjs, jsonwebtoken, @vercel/postgres, cookie listed

- [ ] **Step 3: Commit**

```bash
git add package.json pnpm-lock.yaml
git commit -m "chore: add backend dependencies for user management"
```

---

### Task 1.2: Create Database Schema

**Files:**
- Create: `db/schema.sql`

- [ ] **Step 1: Create database schema file**

```sql
-- db/schema.sql

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'user',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  last_login_at TIMESTAMP
);

-- Enforce single admin constraint
CREATE UNIQUE INDEX IF NOT EXISTS idx_single_admin ON users ((role))
WHERE role = 'admin';

-- Schools table (shared across all users)
-- Note: id uses VARCHAR(50) to match existing data format
CREATE TABLE IF NOT EXISTS schools (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  type VARCHAR(50),
  band VARCHAR(20),
  tuition VARCHAR(100),
  language VARCHAR(50),
  district VARCHAR(100),
  gender VARCHAR(20),
  network VARCHAR(100),
  instruction_mode VARCHAR(100),
  address TEXT,
  phone VARCHAR(50),
  email VARCHAR(100),
  website VARCHAR(255),
  open_status VARCHAR(50),
  transfer_time TEXT,
  description TEXT,
  language_policy TEXT,
  philosophy TEXT
);

-- Applications table (user-specific)
CREATE TABLE IF NOT EXISTS applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  school_id VARCHAR(50) NOT NULL REFERENCES schools(id),
  school_name VARCHAR(255) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT '待提交',
  submit_date DATE,
  exam_date DATE,
  interview_date DATE,
  application_method VARCHAR(100),
  open_grades VARCHAR(50),
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Activities table (tracking user actions)
CREATE TABLE IF NOT EXISTS activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  application_id UUID REFERENCES applications(id) ON DELETE SET NULL,
  school_name VARCHAR(255) NOT NULL,
  activity_type VARCHAR(20) NOT NULL,
  old_status VARCHAR(20),
  new_status VARCHAR(20),
  timestamp TIMESTAMP DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_applications_user_id ON applications(user_id);
CREATE INDEX IF NOT EXISTS idx_applications_school_id ON applications(school_id);
CREATE INDEX IF NOT EXISTS idx_activities_user_id ON activities(user_id);
CREATE INDEX IF NOT EXISTS idx_activities_timestamp ON activities(timestamp DESC);
```

- [ ] **Step 2: Commit**

```bash
git add db/schema.sql
git commit -m "feat: add PostgreSQL database schema for user management"
```

---

### Task 1.3: Create Database Connection Utility

**Files:**
- Create: `lib/db-client.ts`

- [ ] **Step 1: Create database client for serverless functions**

```typescript
// lib/db-client.ts
import { sql } from '@vercel/postgres';

// For local development, use environment variables
// POSTGRES_URL should be set in .env.local for local development
export { sql };
```

- [ ] **Step 2: Create environment configuration**

Create `.env.example`:
```
# PostgreSQL (Vercel Postgres or local)
POSTGRES_URL=

# JWT
JWT_SECRET=your-secret-key-here

# Admin Credentials
ADMIN_EMAIL=ninghsu267@qq.com
ADMIN_PASSWORD=your-admin-password

# Environment
NODE_ENV=development
```

- [ ] **Step 3: Commit**

```bash
git add lib/db-client.ts .env.example
git commit -m "feat: add database client and environment configuration"
```

---

### Task 1.4: Create Seed Script

**Files:**
- Create: `lib/seed.ts`
- Create: `scripts/seed.ts`

- [ ] **Step 1: Create seed script for admin user and schools**

```typescript
// lib/seed.ts
import { sql } from '@vercel/postgres';
import bcrypt from 'bcryptjs';
import schoolsData from '../src/data/schools.json';

const DEFAULT_PASSWORD = 'hk2026!';

export async function seedDatabase() {
  console.log('Seeding database...');

  // Create admin user from environment variables
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set');
  }

  const passwordHash = await bcrypt.hash(adminPassword, 12);

  await sql`
    INSERT INTO users (email, password_hash, role, is_active)
    VALUES (${adminEmail}, ${passwordHash}, 'admin', true)
    ON CONFLICT (email) DO UPDATE SET
      password_hash = ${passwordHash},
      role = 'admin',
      is_active = true
  `;
  console.log('Admin user created/updated');

  // Seed schools
  const schools = schoolsData as any[];
  let inserted = 0;

  for (const school of schools) {
    try {
      await sql`
        INSERT INTO schools (
          id, name, type, band, tuition, language, district, gender,
          network, instruction_mode, address, phone, email, website,
          open_status, transfer_time, description, language_policy, philosophy
        ) VALUES (
          ${school.id},
          ${school.name || ''},
          ${school.type || ''},
          ${school.band || ''},
          ${school.tuition || ''},
          ${school.language || ''},
          ${school.district || ''},
          ${school.gender || ''},
          ${school.network || ''},
          ${school.instructionMode || school.instruction_mode || ''},
          ${school.address || ''},
          ${school.phone || ''},
          ${school.email || ''},
          ${school.website || ''},
          ${school.openStatus || school.open_status || ''},
          ${school.transferTime || school.transfer_time || ''},
          ${school.description || ''},
          ${school.languagePolicy || school.language_policy || ''},
          ${school.philosophy || ''}
        )
        ON CONFLICT (id) DO UPDATE SET
          name = ${school.name || ''},
          type = ${school.type || ''},
          band = ${school.band || ''},
          district = ${school.district || ''},
          open_status = ${school.openStatus || school.open_status || ''}
      `;
      inserted++;
    } catch (error) {
      console.error(`Error inserting school ${school.id}:`, error);
    }
  }

  console.log(`Seeded ${inserted} schools`);
  console.log('Database seeding complete!');
}
```

```typescript
// scripts/seed.ts
import { seedDatabase } from '../lib/seed';
import 'dotenv/config';

seedDatabase()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Seeding failed:', error);
    process.exit(1);
  });
```

- [ ] **Step 2: Add seed script to package.json**

```json
{
  "scripts": {
    "seed": "ts-node scripts/seed.ts"
  }
}
```

- [ ] **Step 3: Commit**

```bash
git add lib/seed.ts scripts/seed.ts package.json
git commit -m "feat: add database seed script for admin and schools"
```

---

## Chunk 2: Authentication API

### Task 2.1: Create Auth Middleware

**Files:**
- Create: `api/_middleware.ts`
- Create: `lib/auth.ts`

- [ ] **Step 1: Create JWT utilities**

```typescript
// lib/auth.ts
import jwt from 'jsonwebtoken';
import { NextApiRequest, NextApiResponse } from 'next';
import cookie from 'cookie';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production';
const JWT_EXPIRY = '7d';

export interface JWTPayload {
  userId: string;
  email: string;
  role: 'admin' | 'user';
}

export function signToken(payload: JWTPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRY });
}

export function verifyToken(token: string): JWTPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as JWTPayload;
  } catch {
    return null;
  }
}

export function setAuthCookie(res: NextApiResponse, token: string): void {
  const isProduction = process.env.NODE_ENV === 'production';

  res.setHeader('Set-Cookie', cookie.serialize('auth_token', token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7, // 7 days
    path: '/',
  }));
}

export function clearAuthCookie(res: NextApiResponse): void {
  res.setHeader('Set-Cookie', cookie.serialize('auth_token', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 0,
    path: '/',
  }));
}

export function getAuthFromCookie(req: NextApiRequest): JWTPayload | null {
  const cookies = cookie.parse(req.headers.cookie || '');
  const token = cookies.auth_token;

  if (!token) return null;

  return verifyToken(token);
}

// Middleware wrapper for API routes
export function withAuth(
  handler: (req: NextApiRequest, res: NextApiResponse, user: JWTPayload) => Promise<void>
) {
  return async (req: NextApiRequest, res: NextApiResponse) => {
    const user = getAuthFromCookie(req);

    if (!user) {
      return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Not authenticated' } });
    }

    return handler(req, res, user);
  };
}

export function withAdminAuth(
  handler: (req: NextApiRequest, res: NextApiResponse, user: JWTPayload) => Promise<void>
) {
  return withAuth(async (req, res, user) => {
    if (user.role !== 'admin') {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Admin access required' } });
    }
    return handler(req, res, user);
  });
}
```

- [ ] **Step 2: Commit**

```bash
git add lib/auth.ts
git commit -m "feat: add JWT authentication utilities"
```

---

### Task 2.2: Create Login API Endpoint

**Files:**
- Create: `api/auth/login.ts`

- [ ] **Step 1: Create login endpoint**

```typescript
// api/auth/login.ts
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { sql } from '@vercel/postgres';
import bcrypt from 'bcryptjs';
import { signToken, setAuthCookie, JWTPayload } from '../../lib/auth';

// Rate limiting (simple in-memory for demo, use Redis in production)
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const attempt = loginAttempts.get(ip);

  if (!attempt || now > attempt.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 }); // 15 minutes
    return true;
  }

  if (attempt.count >= 5) {
    return false;
  }

  attempt.count++;
  return true;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: { code: 'METHOD_NOT_ALLOWED', message: 'Method not allowed' } });
  }

  const ip = req.headers['x-forwarded-for']?.toString() || 'unknown';

  if (!checkRateLimit(ip)) {
    return res.status(429).json({
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many login attempts. Please try again later.',
      },
    });
  }

  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Email and password required' } });
  }

  try {
    const result = await sql`
      SELECT id, email, password_hash, role, is_active
      FROM users
      WHERE email = ${email.toLowerCase()}
    `;

    const user = result.rows[0];

    if (!user) {
      return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Invalid credentials' } });
    }

    if (!user.is_active) {
      return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Account is disabled' } });
    }

    const isValid = await bcrypt.compare(password, user.password_hash);

    if (!isValid) {
      return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Invalid credentials' } });
    }

    // Update last login
    await sql`
      UPDATE users SET last_login_at = NOW() WHERE id = ${user.id}
    `;

    // Clear rate limit on successful login
    loginAttempts.delete(ip);

    // Generate JWT
    const payload: JWTPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
    };

    const token = signToken(payload);
    setAuthCookie(res as any, token);

    return res.status(200).json({
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } });
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add api/auth/login.ts
git commit -m "feat: add login API endpoint with rate limiting"
```

---

### Task 2.3: Create Logout API Endpoint

**Files:**
- Create: `api/auth/logout.ts`

- [ ] **Step 1: Create logout endpoint**

```typescript
// api/auth/logout.ts
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { clearAuthCookie } from '../../lib/auth';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: { code: 'METHOD_NOT_ALLOWED', message: 'Method not allowed' } });
  }

  clearAuthCookie(res as any);

  return res.status(200).json({ success: true });
}
```

- [ ] **Step 2: Commit**

```bash
git add api/auth/logout.ts
git commit -m "feat: add logout API endpoint"
```

---

### Task 2.4: Create Current User API Endpoint

**Files:**
- Create: `api/auth/me.ts`

- [ ] **Step 1: Create me endpoint**

```typescript
// api/auth/me.ts
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { sql } from '@vercel/postgres';
import { getAuthFromCookie, signToken, setAuthCookie } from '../../lib/auth';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: { code: 'METHOD_NOT_ALLOWED', message: 'Method not allowed' } });
  }

  const user = getAuthFromCookie(req as any);

  if (!user) {
    return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Not authenticated' } });
  }

  try {
    // Get fresh user data
    const result = await sql`
      SELECT id, email, role, is_active
      FROM users
      WHERE id = ${user.userId}
    `;

    const dbUser = result.rows[0];

    if (!dbUser || !dbUser.is_active) {
      return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'User not found or disabled' } });
    }

    // Refresh token (sliding expiration)
    const token = signToken(user);
    setAuthCookie(res as any, token);

    return res.status(200).json({
      user: {
        id: dbUser.id,
        email: dbUser.email,
        role: dbUser.role,
      },
    });
  } catch (error) {
    console.error('Get current user error:', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } });
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add api/auth/me.ts
git commit -m "feat: add current user API endpoint with token refresh"
```

---

## Chunk 3: User Management API

### Task 3.1: Create Users List API Endpoint

**Files:**
- Create: `api/users/index.ts`

- [ ] **Step 1: Create users list and create endpoint**

```typescript
// api/users/index.ts
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { sql } from '@vercel/postgres';
import bcrypt from 'bcryptjs';
import { withAdminAuth, JWTPayload } from '../../lib/auth';

const DEFAULT_PASSWORD = 'hk2026!';

async function handleGet(req: VercelRequest, res: VercelResponse, user: JWTPayload) {
  try {
    const result = await sql`
      SELECT
        u.id,
        u.email,
        u.role,
        u.is_active,
        u.created_at,
        u.last_login_at,
        COUNT(a.id) as application_count
      FROM users u
      LEFT JOIN applications a ON u.id = a.user_id
      GROUP BY u.id
      ORDER BY u.created_at DESC
    `;

    return res.status(200).json({ users: result.rows });
  } catch (error) {
    console.error('Get users error:', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } });
  }
}

async function handlePost(req: VercelRequest, res: VercelResponse, user: JWTPayload) {
  const { email, role = 'user' } = req.body;

  if (!email || !email.includes('@')) {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Valid email required' } });
  }

  if (role !== 'user' && role !== 'admin') {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Role must be user or admin' } });
  }

  try {
    const passwordHash = await bcrypt.hash(DEFAULT_PASSWORD, 12);

    const result = await sql`
      INSERT INTO users (email, password_hash, role, is_active)
      VALUES (${email.toLowerCase()}, ${passwordHash}, ${role}, true)
      RETURNING id, email, role, is_active, created_at
    `;

    return res.status(201).json({ user: result.rows[0] });
  } catch (error: any) {
    if (error.code === '23505') {
      return res.status(409).json({ error: { code: 'CONFLICT', message: 'Email already exists' } });
    }
    console.error('Create user error:', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } });
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'GET') {
    return withAdminAuth(handleGet)(req, res);
  }

  if (req.method === 'POST') {
    return withAdminAuth(handlePost)(req, res);
  }

  return res.status(405).json({ error: { code: 'METHOD_NOT_ALLOWED', message: 'Method not allowed' } });
}
```

- [ ] **Step 2: Commit**

```bash
git add api/users/index.ts
git commit -m "feat: add users list and create API endpoints (admin only)"
```

---

### Task 3.2: Create User Update/Delete API Endpoint

**Files:**
- Create: `api/users/[id].ts`

- [ ] **Step 1: Create user update/delete endpoint**

```typescript
// api/users/[id].ts
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { sql } from '@vercel/postgres';
import bcrypt from 'bcryptjs';
import { withAdminAuth, JWTPayload } from '../../lib/auth';

const DEFAULT_PASSWORD = 'hk2026!';

async function handlePatch(req: VercelRequest, res: VercelResponse, adminUser: JWTPayload) {
  const { id } = req.query;
  const { email, is_active } = req.body;

  // Cannot modify own account status
  if (id === adminUser.userId && is_active === false) {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Cannot disable your own account' } });
  }

  try {
    const updates: string[] = [];
    const values: any[] = [];
    let paramCount = 1;

    if (email !== undefined) {
      updates.push(`email = $${paramCount++}`);
      values.push(email.toLowerCase());
    }

    if (is_active !== undefined) {
      updates.push(`is_active = $${paramCount++}`);
      values.push(is_active);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'No updates provided' } });
    }

    updates.push(`updated_at = NOW()`);
    values.push(id);

    const query = `
      UPDATE users
      SET ${updates.join(', ')}
      WHERE id = $${paramCount}
      RETURNING id, email, role, is_active, created_at, last_login_at
    `;

    const result = await sql.query(query, values);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'User not found' } });
    }

    return res.status(200).json({ user: result.rows[0] });
  } catch (error: any) {
    if (error.code === '23505') {
      return res.status(409).json({ error: { code: 'CONFLICT', message: 'Email already exists' } });
    }
    console.error('Update user error:', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } });
  }
}

async function handleDelete(req: VercelRequest, res: VercelResponse, adminUser: JWTPayload) {
  const { id } = req.query;

  if (id === adminUser.userId) {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Cannot delete your own account' } });
  }

  try {
    // Cascade delete will remove applications automatically
    const result = await sql`
      DELETE FROM users WHERE id = ${id} RETURNING id
    `;

    if (result.rows.length === 0) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'User not found' } });
    }

    return res.status(200).json({ success: true });
  } catch (error) {
    console.error('Delete user error:', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } });
  }
}

async function handleResetPassword(req: VercelRequest, res: VercelResponse, adminUser: JWTPayload) {
  const { id } = req.query;

  try {
    const passwordHash = await bcrypt.hash(DEFAULT_PASSWORD, 12);

    const result = await sql`
      UPDATE users
      SET password_hash = ${passwordHash}, updated_at = NOW()
      WHERE id = ${id}
      RETURNING id
    `;

    if (result.rows.length === 0) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'User not found' } });
    }

    return res.status(200).json({ success: true, message: 'Password reset to default' });
  } catch (error) {
    console.error('Reset password error:', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } });
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const { id } = req.query;

  if (!id || typeof id !== 'string') {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'User ID required' } });
  }

  if (req.method === 'PATCH') {
    return withAdminAuth(handlePatch)(req, res);
  }

  if (req.method === 'DELETE') {
    return withAdminAuth(handleDelete)(req, res);
  }

  // Handle reset-password as POST to /api/users/[id]/reset-password
  if (req.method === 'POST' && req.url?.includes('reset-password')) {
    return withAdminAuth(handleResetPassword)(req, res);
  }

  return res.status(405).json({ error: { code: 'METHOD_NOT_ALLOWED', message: 'Method not allowed' } });
}
```

- [ ] **Step 2: Create reset password endpoint**

```typescript
// api/users/[id]/reset-password.ts
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { sql } from '@vercel/postgres';
import bcrypt from 'bcryptjs';
import { withAdminAuth } from '../../../lib/auth';

const DEFAULT_PASSWORD = 'hk2026!';

export default withAdminAuth(async (req: VercelRequest, res: VercelResponse) => {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: { code: 'METHOD_NOT_ALLOWED', message: 'Method not allowed' } });
  }

  const { id } = req.query;

  try {
    const passwordHash = await bcrypt.hash(DEFAULT_PASSWORD, 12);

    const result = await sql`
      UPDATE users
      SET password_hash = ${passwordHash}, updated_at = NOW()
      WHERE id = ${id}
      RETURNING id
    `;

    if (result.rows.length === 0) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'User not found' } });
    }

    return res.status(200).json({ success: true, message: 'Password reset to default' });
  } catch (error) {
    console.error('Reset password error:', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } });
  }
});
```

- [ ] **Step 3: Commit**

```bash
git add api/users/[id].ts api/users/[id]/reset-password.ts
git commit -m "feat: add user update, delete, and reset password API endpoints"
```

---

## Chunk 4: Applications and Schools API

### Task 4.1: Create Applications API Endpoints

**Files:**
- Create: `api/applications/index.ts`
- Create: `api/applications/[id].ts`

- [ ] **Step 1: Create applications list and create endpoint**

```typescript
// api/applications/index.ts
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { sql } from '@vercel/postgres';
import { withAuth, JWTPayload } from '../../lib/auth';

async function handleGet(req: VercelRequest, res: VercelResponse, user: JWTPayload) {
  try {
    const result = await sql`
      SELECT *
      FROM applications
      WHERE user_id = ${user.userId}
      ORDER BY updated_at DESC
    `;

    return res.status(200).json({ applications: result.rows });
  } catch (error) {
    console.error('Get applications error:', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } });
  }
}

async function handlePost(req: VercelRequest, res: VercelResponse, user: JWTPayload) {
  const { schoolId, schoolName, status = '待提交', submitDate, examDate, interviewDate, applicationMethod, openGrades, notes } = req.body;

  if (!schoolId || !schoolName) {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'School ID and name required' } });
  }

  try {
    const result = await sql`
      INSERT INTO applications (
        user_id, school_id, school_name, status,
        submit_date, exam_date, interview_date,
        application_method, open_grades, notes
      ) VALUES (
        ${user.userId}, ${schoolId}, ${schoolName}, ${status},
        ${submitDate || null}, ${examDate || null}, ${interviewDate || null},
        ${applicationMethod || ''}, ${openGrades || ''}, ${notes || ''}
      )
      RETURNING *
    `;

    // Track activity
    await sql`
      INSERT INTO activities (user_id, application_id, school_name, activity_type, new_status)
      VALUES (${user.userId}, ${result.rows[0].id}, ${schoolName}, 'picked', ${status})
    `;

    return res.status(201).json({ application: result.rows[0] });
  } catch (error) {
    console.error('Create application error:', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } });
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'GET') {
    return withAuth(handleGet)(req, res);
  }

  if (req.method === 'POST') {
    return withAuth(handlePost)(req, res);
  }

  return res.status(405).json({ error: { code: 'METHOD_NOT_ALLOWED', message: 'Method not allowed' } });
}
```

- [ ] **Step 2: Create application update/delete endpoint**

```typescript
// api/applications/[id].ts
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { sql } from '@vercel/postgres';
import { withAuth, JWTPayload } from '../../lib/auth';

async function handlePatch(req: VercelRequest, res: VercelResponse, user: JWTPayload) {
  const { id } = req.query;
  const updates = req.body;

  try {
    // First verify ownership
    const existing = await sql`
      SELECT * FROM applications WHERE id = ${id} AND user_id = ${user.userId}
    `;

    if (existing.rows.length === 0) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Application not found' } });
    }

    const oldStatus = existing.rows[0].status;

    const result = await sql`
      UPDATE applications
      SET
        status = ${updates.status || existing.rows[0].status},
        submit_date = ${updates.submitDate || existing.rows[0].submit_date},
        exam_date = ${updates.examDate || existing.rows[0].exam_date},
        interview_date = ${updates.interviewDate || existing.rows[0].interview_date},
        application_method = ${updates.applicationMethod || existing.rows[0].application_method},
        open_grades = ${updates.openGrades || existing.rows[0].open_grades},
        notes = ${updates.notes || existing.rows[0].notes},
        updated_at = NOW()
      WHERE id = ${id} AND user_id = ${user.userId}
      RETURNING *
    `;

    // Track status change activity
    if (updates.status && updates.status !== oldStatus) {
      await sql`
        INSERT INTO activities (user_id, application_id, school_name, activity_type, old_status, new_status)
        VALUES (${user.userId}, ${id}, ${result.rows[0].school_name}, 'status_updated', ${oldStatus}, ${updates.status})
      `;
    }

    return res.status(200).json({ application: result.rows[0] });
  } catch (error) {
    console.error('Update application error:', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } });
  }
}

async function handleDelete(req: VercelRequest, res: VercelResponse, user: JWTPayload) {
  const { id } = req.query;

  try {
    const result = await sql`
      DELETE FROM applications WHERE id = ${id} AND user_id = ${user.userId} RETURNING id
    `;

    if (result.rows.length === 0) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Application not found' } });
    }

    return res.status(200).json({ success: true });
  } catch (error) {
    console.error('Delete application error:', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } });
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const { id } = req.query;

  if (!id || typeof id !== 'string') {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Application ID required' } });
  }

  if (req.method === 'PATCH') {
    return withAuth(handlePatch)(req, res);
  }

  if (req.method === 'DELETE') {
    return withAuth(handleDelete)(req, res);
  }

  return res.status(405).json({ error: { code: 'METHOD_NOT_ALLOWED', message: 'Method not allowed' } });
}
```

- [ ] **Step 3: Commit**

```bash
git add api/applications/index.ts api/applications/[id].ts
git commit -m "feat: add applications API endpoints with user isolation"
```

---

### Task 4.2: Create Schools API Endpoints

**Files:**
- Create: `api/schools/index.ts`
- Create: `api/schools/[id].ts`

- [ ] **Step 1: Create schools list endpoint**

```typescript
// api/schools/index.ts
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { sql } from '@vercel/postgres';
import { withAuth } from '../../lib/auth';

async function handleGet(req: VercelRequest, res: VercelResponse) {
  try {
    const result = await sql`
      SELECT * FROM schools ORDER BY name
    `;

    return res.status(200).json({ schools: result.rows });
  } catch (error) {
    console.error('Get schools error:', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } });
  }
}

async function handleStats(req: VercelRequest, res: VercelResponse) {
  try {
    const appsResult = await sql`
      SELECT status, COUNT(*) as count
      FROM applications
      GROUP BY status
    `;

    const totalResult = await sql`
      SELECT COUNT(*) as total FROM applications
    `;

    const stats: Record<string, number> = {
      '待提交': 0,
      '已提交': 0,
      '待考试': 0,
      '已考试': 0,
      '面试中': 0,
      '已录取': 0,
      '已拒绝': 0,
      '已退出': 0,
    };

    for (const row of appsResult.rows) {
      stats[row.status] = parseInt(row.count);
    }

    const completed = stats['已录取'] + stats['已拒绝'] + stats['已退出'];
    const pendingSubmission = stats['待提交'];

    return res.status(200).json({
      totalTracked: parseInt(totalResult.rows[0].total),
      pendingSubmission,
      upcomingEvents: 0, // TODO: Calculate from dates
      completed,
      statusBreakdown: stats,
    });
  } catch (error) {
    console.error('Get stats error:', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } });
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'GET') {
    // Check if stats request
    if (req.url?.includes('stats')) {
      return withAuth(handleStats)(req, res);
    }
    return withAuth(handleGet)(req, res);
  }

  return res.status(405).json({ error: { code: 'METHOD_NOT_ALLOWED', message: 'Method not allowed' } });
}
```

- [ ] **Step 2: Create school detail endpoint**

```typescript
// api/schools/[id].ts
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { sql } from '@vercel/postgres';
import { withAuth } from '../../lib/auth';

export default withAuth(async (req: VercelRequest, res: VercelResponse) => {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: { code: 'METHOD_NOT_ALLOWED', message: 'Method not allowed' } });
  }

  const { id } = req.query;

  if (!id || typeof id !== 'string') {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'School ID required' } });
  }

  try {
    const result = await sql`
      SELECT * FROM schools WHERE id = ${id}
    `;

    if (result.rows.length === 0) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'School not found' } });
    }

    return res.status(200).json({ school: result.rows[0] });
  } catch (error) {
    console.error('Get school error:', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } });
  }
});
```

- [ ] **Step 3: Commit**

```bash
git add api/schools/index.ts api/schools/[id].ts
git commit -m "feat: add schools API endpoints"
```

---

### Task 4.3: Create Activities API Endpoint

**Files:**
- Create: `api/activities/index.ts`

- [ ] **Step 1: Create activities list endpoint**

```typescript
// api/activities/index.ts
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { sql } from '@vercel/postgres';
import { withAuth } from '../../lib/auth';

export default withAuth(async (req: VercelRequest, res: VercelResponse) => {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: { code: 'METHOD_NOT_ALLOWED', message: 'Method not allowed' } });
  }

  try {
    const result = await sql`
      SELECT *
      FROM activities
      WHERE user_id = ${req.user.userId}
      ORDER BY timestamp DESC
      LIMIT 20
    `;

    return res.status(200).json({ activities: result.rows });
  } catch (error) {
    console.error('Get activities error:', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } });
  }
});
```

- [ ] **Step 2: Commit**

```bash
git add api/activities/index.ts
git commit -m "feat: add activities API endpoint"
```

---

## Chunk 5: Frontend API Client

### Task 5.1: Create API Client

**Files:**
- Create: `src/api/client.ts`
- Create: `src/api/auth.ts`
- Create: `src/api/users.ts`
- Create: `src/api/applications.ts`
- Create: `src/api/schools.ts`

- [ ] **Step 1: Create base API client**

```typescript
// src/api/client.ts
const API_BASE = '/api';

interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

interface ApiResponse<T> {
  data?: T;
  error?: { error: ApiError };
}

export async function apiClient<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE}${endpoint}`;

  const config: RequestInit = {
    ...options,
    credentials: 'include', // Include cookies for auth
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  };

  const response = await fetch(url, config);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error?.message || 'An error occurred');
  }

  return data;
}

export const api = {
  get: <T>(endpoint: string) => apiClient<T>(endpoint),
  post: <T>(endpoint: string, body?: unknown) =>
    apiClient<T>(endpoint, {
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
    }),
  patch: <T>(endpoint: string, body?: unknown) =>
    apiClient<T>(endpoint, {
      method: 'PATCH',
      body: body ? JSON.stringify(body) : undefined,
    }),
  delete: <T>(endpoint: string) =>
    apiClient<T>(endpoint, { method: 'DELETE' }),
};
```

- [ ] **Step 2: Create auth API**

```typescript
// src/api/auth.ts
import { api } from './client';

export interface User {
  id: string;
  email: string;
  role: 'admin' | 'user';
}

export interface LoginResponse {
  user: User;
}

export async function login(email: string, password: string): Promise<LoginResponse> {
  return api.post<LoginResponse>('/auth/login', { email, password });
}

export async function logout(): Promise<void> {
  return api.post('/auth/logout');
}

export async function getCurrentUser(): Promise<{ user: User | null }> {
  try {
    return await api.get<{ user: User }>('/auth/me');
  } catch {
    return { user: null };
  }
}
```

- [ ] **Step 3: Create users API**

```typescript
// src/api/users.ts
import { api } from './client';
import type { User } from './auth';

export interface UserWithStats extends User {
  is_active: boolean;
  created_at: string;
  last_login_at: string | null;
  application_count: number;
}

export async function getUsers(): Promise<{ users: UserWithStats[] }> {
  return api.get<{ users: UserWithStats[] }>('/users');
}

export async function createUser(email: string, role: 'user' | 'admin' = 'user'): Promise<{ user: User }> {
  return api.post<{ user: User }>('/users', { email, role });
}

export async function updateUser(id: string, data: { email?: string; is_active?: boolean }): Promise<{ user: UserWithStats }> {
  return api.patch<{ user: UserWithStats }>(`/users/${id}`, data);
}

export async function deleteUser(id: string): Promise<void> {
  return api.delete(`/users/${id}`);
}

export async function resetUserPassword(id: string): Promise<void> {
  return api.post(`/users/${id}/reset-password`);
}
```

- [ ] **Step 4: Create applications API**

```typescript
// src/api/applications.ts
import { api } from './client';

export interface Application {
  id: string;
  user_id: string;
  school_id: string;
  school_name: string;
  status: string;
  submit_date: string | null;
  exam_date: string | null;
  interview_date: string | null;
  application_method: string;
  open_grades: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export async function getApplications(): Promise<{ applications: Application[] }> {
  return api.get<{ applications: Application[] }>('/applications');
}

export async function createApplication(data: Partial<Application>): Promise<{ application: Application }> {
  return api.post<{ application: Application }>('/applications', data);
}

export async function updateApplication(id: string, data: Partial<Application>): Promise<{ application: Application }> {
  return api.patch<{ application: Application }>(`/applications/${id}`, data);
}

export async function deleteApplication(id: string): Promise<void> {
  return api.delete(`/applications/${id}`);
}
```

- [ ] **Step 5: Create schools API**

```typescript
// src/api/schools.ts
import { api } from './client';
import type { School } from '../types';

export interface DashboardStats {
  totalTracked: number;
  pendingSubmission: number;
  upcomingEvents: number;
  completed: number;
  statusBreakdown: Record<string, number>;
}

export async function getSchools(): Promise<{ schools: School[] }> {
  return api.get<{ schools: School[] }>('/schools');
}

export async function getSchool(id: string): Promise<{ school: School }> {
  return api.get<{ school: School }>(`/schools/${id}`);
}

export async function getDashboardStats(): Promise<DashboardStats> {
  return api.get<DashboardStats>('/schools?stats');
}
```

- [ ] **Step 6: Commit**

```bash
git add src/api/
git commit -m "feat: add frontend API client for all endpoints"
```

---

## Chunk 6: Frontend Authentication

### Task 6.1: Update AuthContext

**Files:**
- Modify: `src/contexts/AuthContext.tsx`

- [ ] **Step 1: Update AuthContext to use API**

```typescript
// src/contexts/AuthContext.tsx
import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { login as apiLogin, logout as apiLogout, getCurrentUser, User } from '../api/auth';

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
  isAdmin: boolean;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for existing session on mount
    getCurrentUser()
      .then((data) => {
        if (data.user) {
          setUser(data.user);
        }
      })
      .catch(() => {
        // Not authenticated
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      const response = await apiLogin(email, password);
      setUser(response.user);
      return true;
    } catch (error) {
      console.error('Login failed:', error);
      return false;
    }
  };

  const logout = async () => {
    try {
      await apiLogout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        logout,
        isAuthenticated: !!user,
        isAdmin: user?.role === 'admin',
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
```

- [ ] **Step 2: Commit**

```bash
git add src/contexts/AuthContext.tsx
git commit -m "feat: update AuthContext to use API authentication"
```

---

### Task 6.2: Update Login Page

**Files:**
- Modify: `src/pages/Login.tsx`

- [ ] **Step 1: Update login page to use new auth**

Read the current Login.tsx and update to use email instead of username.

- [ ] **Step 2: Commit**

```bash
git add src/pages/Login.tsx
git commit -m "feat: update login page to use email authentication"
```

---

## Chunk 7: User Management UI

### Task 7.1: Create User Management Page

**Files:**
- Create: `src/pages/UserManagement.tsx`
- Create: `src/components/users/UserTable.tsx`
- Create: `src/components/users/AddUserModal.tsx`
- Create: `src/components/users/EditUserModal.tsx`

- [ ] **Step 1: Create UserManagement page**

```typescript
// src/pages/UserManagement.tsx
import { useState, useEffect } from 'react';
import { Button, Input, Space, message, Spin } from 'antd';
import { UserAddOutlined } from '@ant-design/icons';
import UserTable from '../components/users/UserTable';
import AddUserModal from '../components/users/AddUserModal';
import EditUserModal from '../components/users/EditUserModal';
import { getUsers, UserWithStats, deleteUser, resetUserPassword } from '../api/users';

export default function UserManagement() {
  const [users, setUsers] = useState<UserWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserWithStats | null>(null);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const response = await getUsers();
      setUsers(response.users);
    } catch (error) {
      message.error('加载用户列表失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleDelete = async (userId: string) => {
    if (!confirm('确定要删除此用户吗？此操作不可撤销。')) {
      return;
    }

    try {
      await deleteUser(userId);
      message.success('用户已删除');
      loadUsers();
    } catch (error) {
      message.error('删除用户失败');
    }
  };

  const handleResetPassword = async (userId: string) => {
    if (!confirm('确定要重置此用户的密码吗？密码将重置为默认值 hk2026!')) {
      return;
    }

    try {
      await resetUserPassword(userId);
      message.success('密码已重置为 hk2026!');
    } catch (error) {
      message.error('重置密码失败');
    }
  };

  const filteredUsers = users.filter((user) =>
    user.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">用户管理</h1>
        <Button
          type="primary"
          icon={<UserAddOutlined />}
          onClick={() => setAddModalOpen(true)}
        >
          添加用户
        </Button>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <Input
          placeholder="搜索用户邮箱..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{ maxWidth: 300, marginBottom: 16 }}
        />

        {loading ? (
          <div className="flex justify-center py-8">
            <Spin />
          </div>
        ) : (
          <UserTable
            users={filteredUsers}
            onEdit={setEditingUser}
            onDelete={handleDelete}
            onResetPassword={handleResetPassword}
          />
        )}
      </div>

      <AddUserModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onSuccess={() => {
          setAddModalOpen(false);
          loadUsers();
        }}
      />

      {editingUser && (
        <EditUserModal
          user={editingUser}
          onClose={() => setEditingUser(null)}
          onSuccess={() => {
            setEditingUser(null);
            loadUsers();
          }}
        />
      )}
    </div>
  );
}
```

- [ ] **Step 2: Create UserTable component**

```typescript
// src/components/users/UserTable.tsx
import { Table, Button, Tag, Space } from 'antd';
import { EditOutlined, DeleteOutlined, KeyOutlined } from '@ant-design/icons';
import type { UserWithStats } from '../../api/users';

interface UserTableProps {
  users: UserWithStats[];
  onEdit: (user: UserWithStats) => void;
  onDelete: (userId: string) => void;
  onResetPassword: (userId: string) => void;
}

export default function UserTable({ users, onEdit, onDelete, onResetPassword }: UserTableProps) {
  const formatLastLogin = (date: string | null) => {
    if (!date) return '从未登录';
    const d = new Date(date);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);

    if (hours < 1) return '刚刚';
    if (hours < 24) return `${hours}小时前`;
    if (days < 7) return `${days}天前`;
    return d.toLocaleDateString('zh-CN');
  };

  return (
    <Table
      dataSource={users}
      rowKey="id"
      pagination={{ pageSize: 10 }}
      columns={[
        {
          title: '邮箱',
          dataIndex: 'email',
          key: 'email',
        },
        {
          title: '角色',
          dataIndex: 'role',
          key: 'role',
          render: (role: string) => (
            <Tag color={role === 'admin' ? 'blue' : 'default'}>
              {role === 'admin' ? '管理员' : '用户'}
            </Tag>
          ),
        },
        {
          title: '状态',
          dataIndex: 'is_active',
          key: 'is_active',
          render: (isActive: boolean) => (
            <Tag color={isActive ? 'green' : 'red'}>
              {isActive ? '启用' : '禁用'}
            </Tag>
          ),
        },
        {
          title: '申请数',
          dataIndex: 'application_count',
          key: 'application_count',
          render: (count: number) => count || 0,
        },
        {
          title: '最后登录',
          dataIndex: 'last_login_at',
          key: 'last_login_at',
          render: formatLastLogin,
        },
        {
          title: '操作',
          key: 'action',
          render: (_, record) => (
            <Space>
              <Button
                type="text"
                icon={<EditOutlined />}
                onClick={() => onEdit(record)}
              />
              <Button
                type="text"
                icon={<KeyOutlined />}
                onClick={() => onResetPassword(record.id)}
                title="重置密码"
              />
              {record.role !== 'admin' && (
                <Button
                  type="text"
                  danger
                  icon={<DeleteOutlined />}
                  onClick={() => onDelete(record.id)}
                />
              )}
            </Space>
          ),
        },
      ]}
    />
  );
}
```

- [ ] **Step 3: Create AddUserModal component**

```typescript
// src/components/users/AddUserModal.tsx
import { useState } from 'react';
import { Modal, Form, Input, Radio, message } from 'antd';
import { createUser } from '../../api/users';

interface AddUserModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function AddUserModal({ open, onClose, onSuccess }: AddUserModalProps) {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setLoading(true);

      await createUser(values.email, values.role);
      message.success('用户创建成功！默认密码: hk2026!');
      form.resetFields();
      onSuccess();
    } catch (error: any) {
      if (error.message?.includes('already exists')) {
        message.error('该邮箱已存在');
      } else {
        message.error('创建用户失败');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      title="添加新用户"
      open={open}
      onCancel={onClose}
      onOk={handleSubmit}
      confirmLoading={loading}
      okText="添加"
      cancelText="取消"
    >
      <Form form={form} layout="vertical" initialValues={{ role: 'user' }}>
        <Form.Item
          name="email"
          label="邮箱"
          rules={[
            { required: true, message: '请输入邮箱' },
            { type: 'email', message: '请输入有效的邮箱地址' },
          ]}
        >
          <Input placeholder="user@example.com" />
        </Form.Item>

        <Form.Item label="默认密码">
          <Input value="hk2026!" disabled />
        </Form.Item>

        <Form.Item name="role" label="角色">
          <Radio.Group>
            <Radio value="user">用户</Radio>
            <Radio value="admin">管理员</Radio>
          </Radio.Group>
        </Form.Item>
      </Form>
    </Modal>
  );
}
```

- [ ] **Step 4: Create EditUserModal component**

```typescript
// src/components/users/EditUserModal.tsx
import { useState } from 'react';
import { Modal, Form, Input, Switch, Button, Space, message } from 'antd';
import { updateUser, UserWithStats, resetUserPassword } from '../../api/users';

interface EditUserModalProps {
  user: UserWithStats;
  onClose: () => void;
  onSuccess: () => void;
}

export default function EditUserModal({ user, onClose, onSuccess }: EditUserModalProps) {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setLoading(true);

      await updateUser(user.id, {
        email: values.email,
        is_active: values.is_active,
      });
      message.success('用户信息已更新');
      onSuccess();
    } catch (error: any) {
      if (error.message?.includes('already exists')) {
        message.error('该邮箱已存在');
      } else {
        message.error('更新用户失败');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!confirm('确定要重置此用户的密码吗？')) return;

    try {
      await resetUserPassword(user.id);
      message.success('密码已重置为 hk2026!');
    } catch (error) {
      message.error('重置密码失败');
    }
  };

  return (
    <Modal
      title="编辑用户"
      open={true}
      onCancel={onClose}
      onOk={handleSubmit}
      confirmLoading={loading}
      okText="保存"
      cancelText="取消"
      footer={[
        <Button key="reset" onClick={handleResetPassword}>
          重置密码
        </Button>,
        <Button key="cancel" onClick={onClose}>
          取消
        </Button>,
        <Button key="submit" type="primary" loading={loading} onClick={handleSubmit}>
          保存
        </Button>,
      ]}
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={{
          email: user.email,
          is_active: user.is_active,
        }}
      >
        <Form.Item
          name="email"
          label="邮箱"
          rules={[
            { required: true, message: '请输入邮箱' },
            { type: 'email', message: '请输入有效的邮箱地址' },
          ]}
        >
          <Input />
        </Form.Item>

        <Form.Item name="is_active" label="状态" valuePropName="checked">
          <Switch checkedChildren="启用" unCheckedChildren="禁用" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
```

- [ ] **Step 5: Commit**

```bash
git add src/pages/UserManagement.tsx src/components/users/
git commit -m "feat: add user management UI with CRUD operations"
```

---

## Chunk 8: Update Sidebar and Routes

### Task 8.1: Update Sidebar with Settings Submenu

**Files:**
- Modify: `src/components/layout/Sidebar.tsx`

- [ ] **Step 1: Update Sidebar to show settings submenu for admin**

Update the Sidebar component to conditionally show the Settings submenu with "系统设置" and "用户管理" options when the user is an admin.

- [ ] **Step 2: Commit**

```bash
git add src/components/layout/Sidebar.tsx
git commit -m "feat: add settings submenu for admin in sidebar"
```

---

### Task 8.2: Update App Routes

**Files:**
- Modify: `src/App.tsx`

- [ ] **Step 1: Add new routes for settings and user management**

Update App.tsx to include routes for:
- `/settings/system` - SystemSettings page
- `/settings/users` - UserManagement page (admin only)

Add route protection for admin-only routes.

- [ ] **Step 2: Commit**

```bash
git add src/App.tsx
git commit -m "feat: add routes for settings pages with admin protection"
```

---

## Chunk 9: Local Development Setup

### Task 9.1: Configure Vercel for Local Development

**Files:**
- Modify: `vercel.json`
- Create: `api/lib/db-local.ts`

- [ ] **Step 1: Update vercel.json for API routes**

```json
{
  "rewrites": [
    { "source": "/api/(.*)", "destination": "/api/$1" }
  ],
  "functions": {
    "api/**/*.ts": {
      "runtime": "@vercel/node@3"
    }
  }
}
```

- [ ] **Step 2: Create local development database client**

Create a database client that works with local PostgreSQL for development.

- [ ] **Step 3: Commit**

```bash
git add vercel.json api/lib/db-local.ts
git commit -m "feat: configure Vercel for local API development"
```

---

### Task 9.2: Create Development Setup Instructions

**Files:**
- Create: `docs/DEVELOPMENT.md`

- [ ] **Step 1: Create development setup guide**

Document how to:
1. Set up local PostgreSQL
2. Run database migrations
3. Seed the database
4. Start the development server with API

- [ ] **Step 2: Commit**

```bash
git add docs/DEVELOPMENT.md
git commit -m "docs: add local development setup guide"
```

---

## Summary

This plan implements the user management system in 9 chunks:

1. **Database Setup** - Schema, seed script, dependencies
2. **Authentication API** - Login, logout, me endpoints
3. **User Management API** - CRUD operations for users
4. **Applications & Schools API** - Data endpoints with user isolation
5. **Frontend API Client** - TypeScript client for all endpoints
6. **Frontend Authentication** - Updated AuthContext and login
7. **User Management UI** - Admin interface for managing users
8. **Sidebar and Routes** - Navigation updates
9. **Local Development** - Setup for local PostgreSQL

Each chunk is independently testable and can be committed separately.
