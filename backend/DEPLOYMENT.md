# Quick Supabase Setup Guide

## Step 1: Create Supabase Account & Project

1. Go to https://supabase.com
2. Sign up or log in
3. Click "New Project"
4. Fill in:
   - **Name**: school-tracker
   - **Database Password**: (create a strong password, save it!)
   - **Region**: Southeast Asia (Tokyo) - closest to Hong Kong
   - **Plan**: Free tier is fine
5. Click "Create new project" and wait ~2 minutes

## Step 2: Get Database Connection String

1. In your Supabase project dashboard, go to **Settings** → **Database**
2. Scroll down to **Connection string** section
3. Copy the **URI** connection string
4. Replace `[YOUR-PASSWORD]` with the password you created in Step 1

Example connection string:
```
postgresql://postgres.xxxxx:YOUR_PASSWORD@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres
```

## Step 3: Add Environment Variables to Vercel

1. Go to https://vercel.com/ninghsu267-2611s-projects/backend/settings/environment-variables
2. Add these variables:

```
DATABASE_URL=<your-connection-string-from-step-2>
JWT_SECRET=<random-32+-character-string>
JWT_REFRESH_SECRET=<different-random-32+-character-string>
FRONTEND_URL=https://school-selector.vercel.app
NODE_ENV=production
```

To generate random secrets, run:
```bash
openssl rand -base64 32
```

## Step 4: Initialize Database

Once environment variables are set, the database will be initialized automatically on the next deployment.

Or manually seed the database locally:
```bash
cd backend
npx prisma db push
npm run seed
```

## Step 5: Deploy Frontend

From the project root:
```bash
vercel --prod
```

Add environment variable:
```
VITE_API_URL=https://backend-bay-two-65.vercel.app
```

## Test the Deployment

```bash
# Test health check
curl https://backend-bay-two-65.vercel.app/health

# Test login (after seeding database)
curl -X POST https://backend-bay-two-65.vercel.app/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"ninghsu267@qq.com","password":"imissMarcus1222!"}'
```

## Admin Credentials

- **Email**: ninghsu267@qq.com
- **Password**: imissMarcus1222!

## Need Help?

If you encounter any issues:
1. Check Vercel function logs: https://vercel.com/ninghsu267-2611s--project/backend
2. Check Supabase logs: Your project → Logs
3. Verify all environment variables are set correctly
