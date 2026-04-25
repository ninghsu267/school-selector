# PostgreSQL Migration - Deployment Guide

## Prerequisites

- Node.js 18+
- PostgreSQL database (local or cloud)
- Vercel CLI (for deployment)

## Local Development

### Option 1: Local PostgreSQL with Docker

1. Start PostgreSQL:
```bash
cd backend
docker compose up -d
```

2. Set environment variables in `.env`:
```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/school_tracker?schema=public"
```

### Option 2: Cloud Database (Supabase/Railway/Neon)

1. Create a PostgreSQL database on:
   - Supabase: https://supabase.com
   - Railway: https://railway.app
   - Neon: https://neon.tech

2. Get your connection string and update `.env`:
```env
DATABASE_URL="postgresql://..."
```

## Database Setup

1. Generate Prisma client:
```bash
npm run db:generate
```

2. Push schema to database:
```bash
npm run db:push
```

3. Seed schools and admin user:
```bash
npm run seed
```

4. (Optional) Open Prisma Studio to view data:
```bash
npm run db:studio
```

## Running the Backend

Development mode:
```bash
npm run dev
```

Server will start at http://localhost:3001

## Production Deployment

### Backend (Vercel)

1. Install Vercel CLI:
```bash
npm i -g vercel
```

2. Deploy:
```bash
cd backend
vercel --prod
```

3. Set environment variables in Vercel dashboard:
   - `DATABASE_URL`
   - `JWT_SECRET` (32+ characters)
   - `JWT_REFRESH_SECRET` (32+ characters)
   - `FRONTEND_URL` (your Vercel frontend URL)
   - `NODE_ENV=production`

### Frontend (Vercel)

1. From project root:
```bash
vercel --prod
```

2. Set environment variable:
   - `VITE_API_URL` (your backend Vercel URL)

## API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - Login
- `POST /api/auth/refresh` - Refresh token
- `POST /api/auth/logout` - Logout
- `GET /api/auth/me` - Get current user

### Schools
- `GET /api/schools` - List all schools
- `GET /api/schools/:id` - Get school by ID
- `POST /api/schools/bulk` - Bulk import (admin)
- `POST /api/schools/refresh` - Clear schools (admin)

### Applications
- `GET /api/applications` - Get user's applications
- `POST /api/applications` - Create application
- `PUT /api/applications/:id` - Update application
- `DELETE /api/applications/:id` - Delete application
- `GET /api/applications/export` - Export as JSON

### Dashboard
- `GET /api/dashboard/stats` - Get user stats

## Admin Login

Email: `ninghsu267@qq.com`
Password: `imissMarcus1222!`

## Testing

```bash
# Health check
curl http://localhost:3001/health

# Login
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"ninghsu267@qq.com","password":"imissMarcus1222!"}'
```

## Troubleshooting

### Database connection errors
- Verify DATABASE_URL is correct
- Check if database is running
- Ensure IP is whitelisted (for cloud databases)

### Authentication errors
- Verify JWT_SECRET is set
- Check token expiration
- Clear localStorage and re-login

### CORS errors
- Update FRONTEND_URL in .env
- Ensure credentials: true in API client
