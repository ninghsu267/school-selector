# User Management System - Product Requirement Document

**Version:** 1.0
**Date:** 2026-04-24
**Status:** Approved

---

## 1. Executive Summary

This document specifies the implementation of a user management system for the HK中学转学易 (School Selector) application. The system will introduce role-based access control, user isolation for application data, and a serverless backend architecture for secure internet deployment.

---

## 2. Background

The current system uses:

- Hardcoded single-user authentication (username stored in frontend code)

- IndexedDB for browser-local storage

- No user isolation (all data in shared browser storage)

This design is unsuitable for internet deployment where multiple users need isolated data and secure authentication.

---

## 3. Goals

| Goal                             | Success Metric                                        |
| -------------------------------- | ----------------------------------------------------- |
| Secure multi-user authentication | Passwords hashed with bcrypt, no plaintext storage    |
| Role-based access control        | Admin has full access, users restricted from Settings |
| Data isolation                   | Each user sees only their own applications            |
| Internet-ready deployment        | Deployable to Vercel with serverless backend          |
| User management by admin         | Admin can create, edit, disable, delete users         |

---

## 4. User Roles and Permissions

### 4.1 Role Definitions

| Role    | Description                                |
| ------- | ------------------------------------------ |
| `admin` | Full system access, can manage users       |
| `user`  | Standard user, cannot access Settings page |

### 4.2 Permission Matrix

| Feature                    | Admin            | User              |
| -------------------------- | ---------------- | ----------------- |
| Dashboard                  | ✅                | ✅                 |
| School Database            | ✅                | ✅                 |
| My Applications            | ✅(own data only) | ✅ (own data only) |
| Settings - System          | ✅                | ❌                 |
| Settings - User Management | ✅                | ❌                 |

### 4.3 Admin Account

| Field    | Value                                              |
| -------- | -------------------------------------------------- |
| Email    | `ninghsu267@qq.com`                                |
| Password | Configured via environment variables at deployment |
| Role     | `admin`                                            |

Only one admin account exists in the system. Admin credentials are set via `ADMIN_EMAIL` and `ADMIN_PASSWORD` environment variables during initial deployment.

---

## 5. Functional Requirements

### 5.1 Authentication

#### 5.1.1 Login

- Users login with email and password

- Password verified against bcrypt hash on server

- On success:

  - JWT token issued in HTTP-only cookie

  - Update user's `last_login_at` timestamp

- On failure: Generic error message (no email enumeration)

#### 5.1.2 Session Management

- JWT token expires after 7 days

- Token stored in HTTP-only, Secure, SameSite=Lax cookie

  - `SameSite=Lax` allows navigation from external links while protecting against CSRF

- Token includes: `userId`, `email`, `role`, `exp`

- Token refresh: Token is refreshed (new expiration) on each API activity (sliding expiration)

- Expired token handling: Redirect to login with message "会话已过期，请重新登录"

#### 5.1.3 Logout

- Clear session cookie

- Redirect to login page

### 5.2 User Management (Admin Only)

#### 5.2.1 View Users

- Display list of all users with columns:

  - Email

  - Role

  - Status (enabled/disabled)

  - Application count

  - Last login time

- Search by email

#### 5.2.2 Add User

- Admin enters email address

- Default password: `hk2026!`

- Role selection: `user` (default) or `admin`

- Email must be unique

#### 5.2.2.1 Password Requirements

- Minimum 6 characters

- Must contain at least one uppercase letter

- Must contain at least one lowercase letter

- Must contain at least one number

- Must contain at least one special character

- Default password `hk2026!` meets all requirements

#### 5.2.3 Edit User

- Change email (must remain unique)

- Enable/disable account status

- Cannot disable own account

#### 5.2.4 Reset Password

- Reset user password to default: `hk2026!`

- Confirmation prompt before reset

#### 5.2.5 Delete User

- Delete user and all associated applications

- Cannot delete own account

- Confirmation prompt before deletion

### 5.3 Application Isolation

- Each user's applications are stored with `user_id` foreign key

- API automatically filters applications by authenticated user

- Users cannot access other users' applications

**Implementation:**
Authentication middleware extracts `userId` from JWT and adds to all database queries:

```typescript
// Middleware adds req.user from JWT
const applications = await sql`
  SELECT * FROM applications
  WHERE user_id = ${req.user.userId}
`;

// Create operation
const application = await sql`
  INSERT INTO applications (user_id, school_id, ...)
  VALUES (${req.user.userId}, ${schoolId}, ...)
`;
```

### 5.4 No Self-Signup

- Users cannot create accounts themselves

- Only admin can create new user accounts

---

## 6. Technical Architecture

### 6.1 System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Frontend (React)                          │
│  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────────────────┐ │
│  │Dashboard│  │Schools  │  │Settings │  │User Management      │ │
│  │         │  │         │  │(系统设置)│  │(用户管理 - admin)   │ │
│  └────┬────┘  └────┬────┘  └────┬────┘  └──────────┬──────────┘ │
│       └────────────┴────────────┴───────────────────┘            │
│                              │                                    │
│                    ┌─────────▼─────────┐                         │
│                    │   API Client      │                         │
│                    │  (fetch)          │                         │
│                    └─────────┬─────────┘                         │
└──────────────────────────────┼──────────────────────────────────┘
                               │ HTTPS
┌──────────────────────────────┼──────────────────────────────────┐
│                    ┌─────────▼─────────┐                         │
│                    │ Vercel Serverless │                         │
│                    │    Functions      │                         │
│                    │  /api/auth/*      │                         │
│                    │  /api/users/*     │                         │
│                    │  /api/apps/*      │                         │
│                    │  /api/schools/*   │                         │
│                    └─────────┬─────────┘                         │
│                              │                                    │
│                    ┌─────────▼─────────┐                         │
│                    │  Vercel Postgres  │                         │
│                    └───────────────────┘                         │
└─────────────────────────────────────────────────────────────────┘
```

### 6.2 Database Schema

```sql
-- Users table
CREATE TABLE users (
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
CREATE UNIQUE INDEX idx_single_admin ON users ((role))
WHERE role = 'admin';

-- Schools table (shared across all users)
-- Note: id uses VARCHAR(50) to match existing data format from schools.json
CREATE TABLE schools (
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
CREATE TABLE applications (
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
-- Note: school_name is denormalized for historical records (preserves name even if school is deleted)
-- Note: application_id uses ON DELETE SET NULL to preserve audit history
CREATE TABLE activities (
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
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_applications_user_id ON applications(user_id);
CREATE INDEX idx_applications_school_id ON applications(school_id);
CREATE INDEX idx_activities_user_id ON activities(user_id);
CREATE INDEX idx_activities_timestamp ON activities(timestamp DESC);
```

### 6.3 API Endpoints

#### Authentication

| Method | Endpoint           | Description               | Auth     |
| ------ | ------------------ | ------------------------- | -------- |
| POST   | `/api/auth/login`  | Login with email/password | Public   |
| POST   | `/api/auth/logout` | Clear session             | Public   |
| GET    | `/api/auth/me`     | Get current user          | Required |

#### Users (Admin Only)

| Method | Endpoint                        | Description     | Auth  |
| ------ | ------------------------------- | --------------- | ----- |
| GET    | `/api/users`                    | List all users  | Admin |
| POST   | `/api/users`                    | Create new user | Admin |
| PATCH  | `/api/users/:id`                | Update user     | Admin |
| DELETE | `/api/users/:id`                | Delete user     | Admin |
| POST   | `/api/users/:id/reset-password` | Reset password  | Admin |

#### Applications

| Method | Endpoint                | Description              | Auth     |
| ------ | ----------------------- | ------------------------ | -------- |
| GET    | `/api/applications`     | List user's applications | Required |
| POST   | `/api/applications`     | Create application       | Required |
| PATCH  | `/api/applications/:id` | Update application       | Required |
| DELETE | `/api/applications/:id` | Delete application       | Required |

#### Activities

| Method | Endpoint          | Description            | Auth     |
| ------ | ----------------- | ---------------------- | -------- |
| GET    | `/api/activities` | List user's activities | Required |

#### Schools

| Method | Endpoint             | Description         | Auth     |
| ------ | -------------------- | ------------------- | -------- |
| GET    | `/api/schools`       | List all schools    | Required |
| GET    | `/api/schools/:id`   | Get school details  | Required |
| GET    | `/api/schools/stats` | Get dashboard stats | Required |

#### Error Responses

Standard error response format:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable message",
    "details": {}
  }
}
```

| Status | Code               | Description              |
| ------ | ------------------ | ------------------------ |
| 400    | `VALIDATION_ERROR` | Invalid input data       |
| 401    | `UNAUTHORIZED`     | Missing or invalid token |
| 403    | `FORBIDDEN`        | Insufficient permissions |
| 404    | `NOT_FOUND`        | Resource not found       |
| 409    | `CONFLICT`         | Duplicate email          |
| 429    | `RATE_LIMITED`     | Too many requests        |
| 500    | `INTERNAL_ERROR`   | Server error             |

#### Rate Limiting

Authentication endpoints have rate limiting to prevent brute force attacks:

- Limit: 5 failed attempts per 15 minutes per IP

- Returns 429 status with `Retry-After` header

### 6.4 Authentication Flow

```
┌──────────┐     ┌──────────┐     ┌──────────┐
│  Client  │     │  Server  │     │ Database │
└────┬─────┘     └────┬─────┘     └────┬─────┘
     │                │                │
     │ POST /login    │                │
     │ {email, pass}  │                │
     │───────────────>│                │
     │                │ SELECT user    │
     │                │───────────────>│
     │                │                │
     │                │<───────────────│
     │                │ (user data)    │
     │                │                │
     │                │ bcrypt.compare │
     │                │                │
     │ Set-Cookie:    │                │
     │ token (httpOnly)               │
     │<───────────────│                │
     │                │                │
```

### 6.5 JWT Token Structure

```json
{
  "sub": "user-uuid",
  "email": "user@example.com",
  "role": "user",
  "iat": 1713945600,
  "exp": 1714550400
}
```

---

## 7. Frontend Design

### 7.1 Route Structure

| Path               | Component                            | Access        |
| ------------------ | ------------------------------------ | ------------- |
| `/login`           | Login                                | Public        |
| `/dashboard`       | Dashboard                            | Authenticated |
| `/schools`         | Schools                              | Authenticated |
| `/settings/system` | SystemSettings                       | Admin only    |
| `/settings/users`  | UserManagement                       | Admin only    |
| `/`                | Redirect to `/dashboard` or `/login` | -             |

### 7.2 Sidebar Navigation

For Admin:

```
📊 总览          → /dashboard
📚 学校库        → /schools
⚙️ 设置          (expanded)
   ├─ 系统设置   → /settings/system
   └─ 用户管理   → /settings/users
```

For User:

```
📊 总览          → /dashboard
📚 学校库        → /schools
```

### 7.3 User Management Page

**Layout:**

- Header: "用户管理" + "添加用户" button

- Search bar: Filter by email

- Table: Email, Role, Status, Application Count, Last Login, Actions

- Actions: Edit (modal), Delete (with confirmation)

**Add User Modal:**

- Email input (required, must be valid email format)

- Role selection (radio: user/admin, default: user)

- Default password displayed: `hk2026!`

**Edit User Modal:**

- Email input (editable)

- Status toggle (enabled/disabled)

- Reset Password button

---

## 8. Data Migration

### 8.1 IndexedDB to Postgres Migration

**Migration Endpoint:** `POST /api/migrate`

When a user first logs into the new system:

1. **Detect local data:** Check if IndexedDB has existing applications

2. **Prompt user:** "发现本地数据，是否迁移到云端？"

  - Options: [迁移] [忽略] [导出到文件]

3. **On migration confirmation:**

  - Read all applications from IndexedDB

  - Send batch to `POST /api/migrate` endpoint

  - Server associates each application with current user

  - Track migration progress (show progress bar for large datasets)

  - On success: Clear local IndexedDB, set migration flag in localStorage

  - On failure: Show error, allow retry, do not clear local data

4. **On decline:** Local data remains in IndexedDB (accessible via browser only)

5. **Export option:** Allow user to download applications as JSON before migration

**Migration Status Tracking:**

```typescript
// localStorage flag after successful migration
localStorage.setItem('migration_completed', 'true');
localStorage.setItem('migration_date', new Date().toISOString());
```

**Error Handling:**

- Network failure: Retry with exponential backoff (max 3 attempts)

- Partial failure: Resume from last successful batch

- Server error: Log error, offer manual export

### 8.2 Initial Data Seeding

**Admin User:**
Admin credentials are configured via environment variables:

- `ADMIN_EMAIL`: Admin login email

- `ADMIN_PASSWORD`: Admin password (hashed with bcrypt before storage)

Seed script creates admin on first run:

```typescript
// db/seed.ts
const adminEmail = process.env.ADMIN_EMAIL;
const adminPassword = process.env.ADMIN_PASSWORD;
const passwordHash = await bcrypt.hash(adminPassword, 12);

await sql`
  INSERT INTO users (email, password_hash, role, is_active)
  VALUES (${adminEmail}, ${passwordHash}, 'admin', true)
  ON CONFLICT (email) DO NOTHING
`;
```

**Schools Data:**

- Import from `src/data/schools.json` (~479 schools)

- Run during initial deployment

---

## 9. Security Considerations

### 9.1 Password Security

- Passwords hashed with bcrypt (cost factor 12)

- No plaintext password storage

- Default password `hk2026!` should be changed by users (future enhancement)

### 9.2 Session Security

- JWT stored in HTTP-only cookie (not accessible to JavaScript)

- Secure flag enabled (HTTPS only)

- SameSite=Lax to prevent CSRF while allowing external link navigation

- 7-day expiration with sliding refresh on activity

### 9.3 API Security

- All endpoints require authentication except `/api/auth/login`

- Role-based middleware for admin endpoints

- Input validation on all endpoints

- SQL injection prevention via parameterized queries

- Rate limiting on authentication endpoints (5 attempts / 15 min / IP)

### 9.4 Frontend Security

- No sensitive data in localStorage

- Token rotation not implemented (future enhancement)

- Logout clears all session data

---

## 10. File Structure

### 10.1 New Files

```
src/
├── api/
│   ├── auth.ts              # Auth API calls
│   ├── users.ts             # User management API
│   ├── applications.ts      # Applications API
│   ├── schools.ts           # Schools API
│   └── client.ts            # Fetch wrapper with auth

api/                          # Vercel serverless functions
├── auth/
│   ├── login.ts
│   ├── logout.ts
│   └── me.ts
├── users/
│   ├── index.ts
│   └── [id].ts
├── applications/
│   ├── index.ts
│   └── [id].ts
├── activities/
│   └── index.ts
└── schools/
    ├── index.ts
    └── [id].ts

db/
├── schema.sql               # Database schema
├── seed.ts                  # Seed script
└── migrations/              # Future migrations

src/pages/
└── UserManagement.tsx       # User management page

src/components/
└── users/
    ├── UserTable.tsx
    ├── AddUserModal.tsx
    └── EditUserModal.tsx
```

### 10.2 Modified Files

```
src/
├── contexts/AuthContext.tsx  # Connect to API
├── components/layout/Sidebar.tsx  # Add submenu for admin
├── pages/Settings.tsx        # Split into system settings
├── App.tsx                   # Add new routes
└── lib/db.ts                 # DEPRECATED (remove after migration)
```

---

## 11. Dependencies

### 11.1 New Dependencies

| Package            | Purpose                                  |
| ------------------ | ---------------------------------------- |
| `bcryptjs`         | Password hashing in serverless functions |
| `jsonwebtoken`     | JWT generation and verification          |
| `@vercel/postgres` | Vercel Postgres client                   |
| `cookie`           | Cookie parsing in serverless functions   |

### 11.2 Environment Variables

```
# Vercel Postgres (auto-configured by Vercel)
POSTGRES_URL=
POSTGRES_PRISMA_URL=
POSTGRES_URL_NON_POOLING=
POSTGRES_USER=
POSTGRES_HOST=
POSTGRES_PASSWORD=
POSTGRES_DATABASE=

# JWT
JWT_SECRET=<random-256-bit-secret>

# Admin Credentials
ADMIN_EMAIL=ninghsu267@qq.com
ADMIN_PASSWORD=<secure-password>
```

---

## 12. Testing Requirements

### 12.1 Unit Tests

- Password hashing/verification

- JWT generation/validation

- API endpoint authorization

### 12.2 Integration Tests

- Login flow

- User CRUD operations

- Application isolation between users

- Role-based access control

### 12.3 E2E Tests (Playwright)

- Admin can access all pages

- User cannot access Settings

- User management CRUD

- Application isolation

---

## 13. Deployment

### 13.1 Vercel Configuration

```json
// vercel.json
{
  "functions": {
    "api/**/*.ts": {
      "runtime": "@vercel/node@3"
    }
  }
}
```

### 13.2 Deployment Steps

1. Create Vercel Postgres database in Vercel dashboard

2. Set environment variables in Vercel dashboard:

  - `JWT_SECRET` (generate with `openssl rand -base64 32`)

  - `ADMIN_EMAIL` and `ADMIN_PASSWORD`

3. Run schema migration (automatic on first deployment)

4. Seed admin user and schools data (automatic on first deployment)

5. Deploy frontend and serverless functions

6. Verify login with admin credentials

---

## 14. Future Enhancements (Out of Scope)

- Password change functionality for users

- Email verification for new accounts

- Password reset via email

- Two-factor authentication

- Audit logging for admin actions

- User session management (view active sessions)

---

## 15. Acceptance Criteria

| ID   | Criteria                                                   |
| ---- | ---------------------------------------------------------- |
| AC1  | Admin can login with configured credentials                |
| AC2  | Admin can create new users with email and default password |
| AC3  | Admin can disable, enable, and delete users                |
| AC4  | Admin can reset user passwords to `hk2026!`                |
| AC5  | User cannot access Settings page                           |
| AC6  | Each user sees only their own applications                 |
| AC7  | School database is shared across all users                 |
| AC8  | No self-signup option available                            |
| AC9  | Passwords are bcrypt hashed, not plaintext                 |
| AC10 | System deployable to Vercel with Vercel Postgres           |
| AC11 | Rate limiting protects authentication endpoints            |
| AC12 | Only one admin account can exist in system                 |

---

## 16. Glossary

| Term                | Definition                                              |
| ------------------- | ------------------------------------------------------- |
| Admin               | User with role `admin`, full system access              |
| User                | User with role `user`, restricted access                |
| JWT                 | JSON Web Token, used for session management             |
| bcrypt              | Password hashing algorithm                              |
| Serverless Function | API endpoint running on Vercel without dedicated server |

