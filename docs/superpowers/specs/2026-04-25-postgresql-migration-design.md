# PostgreSQL Migration Design

## Context

Migrate the Hong Kong School Transfer Application Tracker from IndexedDB to PostgreSQL for multi-user production deployment.

## Requirements

- **Deployment**: Local Docker development, Vercel + managed PostgreSQL for production
- **Migration**: Complete replacement of IndexedDB, migrate existing 5 applications
- **Use Case**: Multi-user production app with robust security
- **Timeline**: Ready for production deployment

## Architecture

### System Overview

```
┌─────────────────┐         ┌─────────────────┐
│   React Client  │ ──────▶ │  Fastify API    │
│   (Frontend)    │ ◀────── │   (Backend)     │
└─────────────────┘         └─────────────────┘
                                      │
                                      ▼
                            ┌─────────────────┐
                            │   PostgreSQL    │
                            │    Database     │
                            └─────────────────┘
```

### Technology Stack

**Frontend:**
- React 19 + TypeScript + Vite
- Ant Design + Tailwind CSS
- Axios API client
- JWT token management

**Backend:**
- Fastify (Node.js framework)
- Prisma ORM
- JWT authentication (access + refresh tokens)
- Zod validation
- Pino logging

**Database:**
- PostgreSQL 16
- Connection pooling (PgBouncer)
- Row-level security

**Deployment:**
- Frontend: Vercel
- Backend: Vercel Serverless Functions or Railway
- Database: Supabase/Railway/Neon

## Database Schema

### Tables

**users**
- id (UUID, PK)
- email (VARCHAR(255), UNIQUE)
- password_hash (VARCHAR(255))
- role (ENUM: 'admin', 'user')
- is_active (BOOLEAN)
- created_at, updated_at (TIMESTAMP)
- last_login_at (TIMESTAMP)

**schools**
- id (VARCHAR(100), PK)
- name, type, band, tuition, language, district, gender
- instruction_mode, address, phone, email, website
- open_status, transfer_time, description
- language_policy, philosophy
- created_at, updated_at (TIMESTAMP)
- Indexes: name, band, district, type, language, gender

**applications**
- id (UUID, PK)
- user_id (UUID, FK → users.id, ON DELETE CASCADE)
- school_id (VARCHAR(100), FK → schools.id)
- school_name (VARCHAR(255))
- status (ENUM: '待提交', '已提交', '待考试', '已考试', '面试中', '已录取', '已拒绝', '已退出')
- submit_date, exam_date, interview_date (DATE, nullable)
- application_method, open_grades, notes (TEXT)
- created_at, updated_at (TIMESTAMP)
- UNIQUE(user_id, school_id)
- Indexes: user_id, school_id, status, updated_at, exam_date, interview_date

**application_activities**
- id (UUID, PK)
- application_id (UUID, FK → applications.id, ON DELETE CASCADE)
- user_id (UUID, FK → users.id, ON DELETE CASCADE)
- school_name (VARCHAR(255))
- activity_type (ENUM: 'picked', 'status_updated')
- old_status, new_status (ENUM, nullable)
- timestamp (TIMESTAMP)
- Indexes: user_id, application_id, timestamp

## API Design

### Authentication Endpoints

- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - Login (returns JWT tokens)
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/logout` - Logout
- `GET /api/auth/me` - Get current user

### Schools Endpoints

- `GET /api/schools` - List all schools (with filtering & pagination)
- `GET /api/schools/:id` - Get school by ID
- `POST /api/schools/bulk` - Bulk import (admin)
- `POST /api/schools/refresh` - Re-seed schools (admin)

### Applications Endpoints

- `GET /api/applications` - Get user's applications
- `POST /api/applications` - Create application
- `PUT /api/applications/:id` - Update application
- `DELETE /api/applications/:id` - Delete application
- `GET /api/applications/export` - Export as JSON

### Dashboard Endpoints

- `GET /api/dashboard/stats` - Get user's dashboard stats

## Authentication & Security

### JWT Token Strategy

- **Access Token**: 15 minutes expiry, stored in localStorage
- **Refresh Token**: 7 days expiry, stored in HTTP-only cookie
- **Password Hashing**: bcrypt with cost factor 12

### Security Measures

- Rate limiting on auth endpoints
- CORS restricted to frontend domain
- Input validation with Zod schemas
- SQL injection prevention via Prisma
- HTTPS required for production

## Frontend Integration

### API Client

```typescript
// src/lib/api-client.ts
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: { 'Content-Type': 'application/json' }
});

// Auto-add auth token
api.interceptors.request.use(config => {
  const token = localStorage.getItem('access_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Auto-refresh expired tokens
api.interceptors.response.use(null, async error => {
  if (error.response?.status === 401) {
    // Try to refresh token
    const newToken = await refreshToken();
    error.config.headers.Authorization = `Bearer ${newToken}`;
    return api.request(error.config);
  }
  throw error;
});
```

### Replace IndexedDB Calls

- Replace all `src/lib/db.ts` calls with API client calls
- Update `src/lib/db-new.ts` to use API instead of IndexedDB
- Update `src/contexts/AuthContext.tsx` to use API auth endpoints

## Deployment Strategy

### Development

1. **Docker Setup**
   ```yaml
   # docker-compose.yml
   services:
     postgres:
       image: postgres:16
       environment:
         POSTGRES_PASSWORD: postgres
       ports:
         - "5432:5432"
       volumes:
         - postgres_data:/var/lib/postgresql/data
   ```

2. **Environment Variables**
   ```env
   DATABASE_URL="postgresql://postgres:postgres@localhost:5432/school_tracker"
   JWT_SECRET="dev-secret-change-in-production"
   JWT_REFRESH_SECRET="dev-refresh-secret-change-in-production"
   ```

### Production

1. **Database**: Create managed PostgreSQL (Supabase/Railway/Neon)
2. **Backend**: Deploy to Vercel or Railway
3. **Frontend**: Deploy to Vercel
4. **Environment Variables**: Set production secrets in Vercel dashboard

## Migration Steps

### Phase 1: Backend Setup
1. Initialize Fastify project in `backend/` directory
2. Set up Prisma with PostgreSQL schema
3. Create initial migration
4. Implement JWT authentication
5. Create seed script for 479 schools

### Phase 2: API Implementation
1. Implement auth endpoints
2. Implement schools CRUD
3. Implement applications CRUD
4. Implement dashboard stats
5. Add input validation and error handling

### Phase 3: Frontend Integration
1. Create API client service
2. Update AuthContext to use API
3. Replace all IndexedDB calls with API calls
4. Add error handling and loading states
5. Test authentication flow

### Phase 4: Data Migration
1. Export existing IndexedDB data
2. Create migration script
3. Import data to PostgreSQL
4. Verify data integrity

### Phase 5: Production Deployment
1. Set up production PostgreSQL database
2. Deploy backend to Vercel/Railway
3. Deploy frontend to Vercel
4. Configure environment variables
5. Run production tests

## Success Criteria

- ✅ All 479 schools imported
- ✅ User registration and login working
- ✅ JWT authentication functioning
- ✅ All CRUD operations via API
- ✅ Multi-tenancy enforced
- ✅ Existing data migrated
- ✅ Production deployment successful
- ✅ All tests passing

## Testing Strategy

1. **Unit Tests**: Test services and utilities
2. **Integration Tests**: Test API endpoints
3. **E2E Tests**: Run existing Playwright tests
4. **Migration Tests**: Verify data integrity after migration

## Performance Targets

- API response time: < 200ms
- Database queries: < 50ms
- Page load time: < 2s
- Concurrent users: 100+

## Risk Mitigation

- **Data Loss**: Export IndexedDB before migration, keep backup
- **Downtime**: Deploy during low-traffic period
- **Security**: Use environment variables for secrets, enable HTTPS
- **Performance**: Add database indexes, implement connection pooling
