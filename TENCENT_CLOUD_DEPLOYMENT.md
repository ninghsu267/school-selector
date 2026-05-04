# Tencent Cloud Deployment Guide
## HK中学转学易 (school-selector)

This guide walks you end-to-end from **purchasing a Tencent Cloud server** to having the system running with your existing local data migrated.

**Chosen stack (per your selections):**
- **Region:** Hong Kong (no ICP filing required)
- **Compute:** Tencent Cloud Lighthouse 轻量应用服务器
- **Database:** Self-hosted PostgreSQL 16 in Docker on the same VM
- **Access:** Public IP only — no custom domain, HTTP only

---

## 0. Architecture Overview

```
                        ┌────────────────────────────────────────┐
                        │  Tencent Cloud Lighthouse  (HK region) │
                        │  Public IP: e.g. 43.xxx.xxx.xxx        │
                        │                                        │
   Browser ──HTTP:80──►  │  Nginx                                 │
                        │   ├─ /        → /var/www/school (dist) │
                        │   └─ /api/*   → 127.0.0.1:3001         │
                        │                                        │
                        │  Fastify backend  (systemd, :3001)     │
                        │   └─ Prisma ──► PostgreSQL 16 (Docker) │
                        │                  127.0.0.1:5432        │
                        └────────────────────────────────────────┘
```

**Why this layout:**
- One VM = one bill, easy to reason about.
- Nginx fronts everything on port 80, so the browser sees a single origin → no CORS, no cross-site cookie issues.
- PostgreSQL bound to `127.0.0.1` only (never exposed to the internet).
- Daily `pg_dump` cron writes nightly backups to a local folder; you can upload those to Tencent COS later if you want offsite backups.

---

## 1. Prerequisites (do these once, locally)

1. **Tencent Cloud account.** Sign up at <https://cloud.tencent.com/>.
2. **Real-name verification (实名认证).**
   - 个人 (personal) or 企业 (enterprise). Personal is fine.
   - Mainland ID + face scan via WeChat, OR HKID/passport for international users.
   - Without this, you cannot purchase any compute resource.
3. **Payment method.** WeChat Pay, Alipay, UnionPay, or international Visa/Mastercard.
4. **SSH key on your Mac:**
   ```bash
   # If you don't already have one
   ls ~/.ssh/id_ed25519.pub 2>/dev/null || ssh-keygen -t ed25519 -C "school-selector-deploy"
   cat ~/.ssh/id_ed25519.pub   # copy this for step 1.5
   ```
5. **Confirm `pg_dump` works locally** (you have 14.20 installed):
   ```bash
   pg_dump --version
   ```
6. **Decide credentials you'll use on the server.** Pre-generate them now so you can paste later:
   ```bash
   # Run these locally — write the output down somewhere safe
   echo "PG_PASSWORD=$(openssl rand -base64 24)"
   echo "JWT_SECRET=$(openssl rand -base64 32)"
   echo "JWT_REFRESH_SECRET=$(openssl rand -base64 32)"
   ```

---

## 2. Purchase the Lighthouse Instance

### 2.1 Open the console
Go to <https://console.cloud.tencent.com/lighthouse>.

### 2.2 Click **新建** (New) → choose:

| Field | Value | Notes |
|---|---|---|
| **地域 (Region)** | **中国香港 (Hong Kong)** | Required to skip ICP filing. |
| **可用区 (Availability Zone)** | Random / 随机 | Either zone is fine. |
| **镜像 (Image)** | **应用模板 → Docker CE** (Ubuntu 22.04 base) | Saves the Docker install step. If only OS images are shown, pick **Ubuntu Server 22.04 LTS** and install Docker manually in §3.1. |
| **套餐 (Package)** | **2 vCPU / 4 GB RAM / 80 GB SSD / 6 Mbps** | Minimum recommended. Smaller (2C/2G) will swap heavily once Postgres + Node + Nginx are running. |
| **购买时长 (Term)** | 1 month to start | Renew yearly later for ~15-20 % discount. |
| **实例名称 (Instance name)** | `school-selector-prod` | Anything; cosmetic. |
| **管理员密码 (Admin password)** | Set a strong password | You'll mostly log in by SSH key, but you need a password for the web console fallback. |

### 2.3 Pay
Confirm the order and pay. Provisioning usually takes 30-90 seconds.

### 2.4 Note the public IP
Once the instance shows **运行中 (Running)** in the console, copy its **公网 IP** — call this `<SERVER_IP>` for the rest of the guide.

### 2.5 Add your SSH key
1. In the Lighthouse console, click your instance → **密钥 (Keys)** tab.
2. **新建密钥** → paste the contents of `~/.ssh/id_ed25519.pub` from step 1.4.
3. **绑定密钥 (Bind key)** to the instance. The console will reboot it (~30 s).

### 2.6 Configure firewall
Lighthouse has a separate firewall from CVM security groups.

In the instance page → **防火墙 (Firewall)** → add the rule below if not already present:

| 应用类型 | 来源 | 协议端口 | 策略 |
|---|---|---|---|
| HTTP (80) | 0.0.0.0/0 | TCP:80 | 允许 |
| SSH (22) | 0.0.0.0/0 (or your IP) | TCP:22 | 允许 |
| **(do NOT open 3001 or 5432)** | — | — | — |

Backend (3001) and Postgres (5432) stay on `127.0.0.1` — Nginx is the only path in.

---

## 3. First-time Server Setup

### 3.1 SSH in
```bash
ssh ubuntu@<SERVER_IP>          # if you used the Docker CE app image
# or
ssh root@<SERVER_IP>            # if you used a plain Ubuntu image
```

If the connection fails, double-check that the SSH key was bound (§2.5) and the firewall allows port 22.

### 3.2 Create a non-root user (skip if image already gave you `ubuntu`)
```bash
adduser deploy
usermod -aG sudo deploy
mkdir -p /home/deploy/.ssh
cp ~/.ssh/authorized_keys /home/deploy/.ssh/
chown -R deploy:deploy /home/deploy/.ssh
chmod 700 /home/deploy/.ssh && chmod 600 /home/deploy/.ssh/authorized_keys
```
From now on, log in as `deploy` (`ssh deploy@<SERVER_IP>`).

### 3.3 Update the OS
```bash
sudo apt-get update && sudo apt-get -y upgrade
sudo apt-get -y install build-essential curl ca-certificates gnupg ufw git unzip
```

### 3.4 Add a 2 GB swapfile
4 GB RAM is enough but `pnpm build` peaks high — swap prevents OOM kills:
```bash
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
free -h
```

### 3.5 (Optional) Host-level firewall
The Lighthouse cloud firewall is the primary defense, but adding `ufw` is a cheap extra layer:
```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw --force enable
sudo ufw status
```

---

## 4. Install Runtime Dependencies

Skip §4.1 if you used the **Docker CE** app image — it's already installed.

### 4.1 Docker + Docker Compose plugin
```bash
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER
newgrp docker        # apply group without re-login
docker --version
docker compose version
```

### 4.2 Node.js 20 LTS via NodeSource
```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs
node --version       # should show v20.x
sudo npm install -g pnpm pm2
```

### 4.3 Nginx
```bash
sudo apt-get install -y nginx
sudo systemctl enable --now nginx
curl -I http://localhost                # 200 OK from default page
```

---

## 5. Run PostgreSQL in Docker

### 5.1 Create a working directory
```bash
sudo mkdir -p /srv/school-selector
sudo chown $USER:$USER /srv/school-selector
cd /srv/school-selector
mkdir -p pgdata backups
```

### 5.2 Write the compose file
```bash
cat > /srv/school-selector/docker-compose.yml <<'YAML'
services:
  postgres:
    image: postgres:16-alpine
    container_name: school_tracker_db
    restart: always
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
      POSTGRES_DB: school_tracker
    ports:
      - "127.0.0.1:5432:5432"   # 127.0.0.1 = NOT exposed to internet
    volumes:
      - ./pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 10s
      timeout: 5s
      retries: 5
YAML
```

### 5.3 Bring it up

Use the `PG_PASSWORD` you generated in §1.6:

```bash
echo "POSTGRES_PASSWORD=<paste-PG_PASSWORD-here>" > /srv/school-selector/.env.docker
docker compose --env-file /srv/school-selector/.env.docker -f /srv/school-selector/docker-compose.yml up -d
docker ps                            # school_tracker_db should be healthy
docker exec -it school_tracker_db psql -U postgres -c '\l'   # connectivity check
```

---

## 6. Migrate Local Data to the Server

You currently have **479 schools / 1 user / 80 applications / 138 activities / 47 logs (≈10 MB)** in your local Postgres at `localhost:5433/school_selector`.

### 6.1 Dump on your Mac
```bash
# On your local machine, in any directory
pg_dump -h localhost -p 5433 -U cipher -d school_selector \
  --no-owner --no-privileges --clean --if-exists \
  -f /tmp/school_selector.sql

ls -lh /tmp/school_selector.sql      # should be a few MB
```

The flags matter:
- `--no-owner` / `--no-privileges` — strips your local `cipher` ownership so the dump can be loaded as `postgres` on the server.
- `--clean --if-exists` — generates `DROP ... IF EXISTS` before recreating, so reruns are idempotent.

### 6.2 Upload to the server
```bash
# On your local machine
scp /tmp/school_selector.sql deploy@<SERVER_IP>:/srv/school-selector/
```

### 6.3 Restore inside the container
```bash
# On the server
cat /srv/school-selector/school_selector.sql | \
  docker exec -i school_tracker_db psql -U postgres -d school_tracker
```

You should see `CREATE TABLE`, `COPY`, `ALTER TABLE` lines stream by. Errors of the form `NOTICE: ... does not exist, skipping` are fine — they come from `--if-exists`.

### 6.4 Verify
```bash
docker exec -it school_tracker_db psql -U postgres -d school_tracker -c "
  SELECT 'schools' AS t, COUNT(*) FROM schools UNION ALL
  SELECT 'users', COUNT(*) FROM users UNION ALL
  SELECT 'applications', COUNT(*) FROM applications UNION ALL
  SELECT 'application_activities', COUNT(*) FROM application_activities UNION ALL
  SELECT 'application_logs', COUNT(*) FROM application_logs;"
```

Expected output (must match local):
```
           t            | count
------------------------+-------
 schools                |   479
 users                  |     1
 applications           |    80
 application_activities |   138
 application_logs       |    47
```

If any row is short, re-run §6.3 — the `--clean` dump is safe to re-apply.

### 6.5 Delete the dump from the server (it contains password hashes)
```bash
shred -u /srv/school-selector/school_selector.sql
```

---

## 7. Deploy the Backend

### 7.1 Get the code onto the server

Pick one option:

**Option A — Git clone (recommended if your repo is on GitHub):**
```bash
cd /srv/school-selector
git clone <your-repo-url> app
cd app
```

**Option B — rsync from your Mac:**
```bash
# On your Mac, from the project root
rsync -av --exclude node_modules --exclude .git --exclude dist \
  --exclude backend/node_modules --exclude backend/dist \
  ./ deploy@<SERVER_IP>:/srv/school-selector/app/
```

### 7.2 Patch two things in the source

These two patches make the app work behind Nginx on a single HTTP origin (no domain, no TLS).

> **You can either edit on your laptop and redeploy, or `nano`/`vim` on the server. Whichever you pick, commit them once you're sure they work.**

**Patch ①: `backend/src/index.ts`** — let any origin in (Nginx makes it same-origin anyway, but this avoids confusion if you ever hit the IP:port directly):

```diff
 fastify.register(cors, {
-  origin: [
-    'http://localhost:5173',
-    'http://localhost:5174',
-    'http://localhost:5175',
-    process.env.FRONTEND_URL
-  ].filter(Boolean),
+  origin: process.env.FRONTEND_URL || true,
   credentials: true,
   methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
 });
```

**Patch ②: cookie `secure` flag** — over plain HTTP, browsers silently drop cookies that have the `Secure` attribute. Make it explicit:

In `backend/src/routes/auth.ts` (and `backend/api/index.ts` if you also intend to keep that path) replace every `secure: process.env.NODE_ENV === 'production'` with:

```ts
secure: process.env.COOKIE_SECURE === 'true',
```

Then we'll set `COOKIE_SECURE=false` in the env (see §7.4). When you later add HTTPS, flip it to `true`.

**Patch ③: `src/lib/api-client.ts`** — currently the production branch points at `/_/backend` (Vercel-only). Use `/api` since Nginx will proxy `/api/*`:

```diff
 const API_URL = import.meta.env.PROD
-  ? '/_/backend'
-  : (import.meta.env.VITE_API_URL || 'http://localhost:3001');
+  ? ''                                           // same origin, paths already start with /api
+  : (import.meta.env.VITE_API_URL || 'http://localhost:3001');
```

(Every API call already starts with `/api/...`, so an empty base URL works in production.)

### 7.3 Install backend deps and generate the Prisma client
```bash
cd /srv/school-selector/app/backend
npm install                  # backend uses npm (package-lock.json)
npx prisma generate
```

### 7.4 Backend `.env`
```bash
cat > /srv/school-selector/app/backend/.env <<EOF
DATABASE_URL="postgresql://postgres:<paste-PG_PASSWORD>@127.0.0.1:5432/school_tracker?schema=public"
JWT_SECRET="<paste-JWT_SECRET>"
JWT_REFRESH_SECRET="<paste-JWT_REFRESH_SECRET>"
FRONTEND_URL="http://<SERVER_IP>"
COOKIE_SECURE=false
PORT=3001
NODE_ENV=production
EOF
chmod 600 /srv/school-selector/app/backend/.env
```

### 7.5 Smoke-test the backend in the foreground
```bash
cd /srv/school-selector/app/backend
npx tsx src/index.ts &
sleep 3
curl -s http://127.0.0.1:3001/health
# expected: {"status":"ok","timestamp":"..."}
kill %1
```

If the health check passes, move on. If you get DB connection errors, re-check the DATABASE_URL password and that the Postgres container is healthy.

### 7.6 Run it as a systemd service
```bash
sudo tee /etc/systemd/system/school-selector-backend.service > /dev/null <<'UNIT'
[Unit]
Description=school-selector backend (Fastify)
After=network.target docker.service
Requires=docker.service

[Service]
Type=simple
User=deploy
WorkingDirectory=/srv/school-selector/app/backend
EnvironmentFile=/srv/school-selector/app/backend/.env
ExecStart=/usr/bin/npx tsx src/index.ts
Restart=on-failure
RestartSec=5
StandardOutput=append:/var/log/school-selector-backend.log
StandardError=append:/var/log/school-selector-backend.log

[Install]
WantedBy=multi-user.target
UNIT

sudo touch /var/log/school-selector-backend.log
sudo chown deploy:deploy /var/log/school-selector-backend.log
sudo systemctl daemon-reload
sudo systemctl enable --now school-selector-backend
sudo systemctl status school-selector-backend --no-pager
curl -s http://127.0.0.1:3001/health
```

> **Why systemd over PM2?** Both work. systemd ships with the OS, restarts with the machine for free, and you only need to learn one command set (`journalctl`, `systemctl`). If you prefer PM2 (`pm2 start --name backend "npx tsx src/index.ts"` / `pm2 startup` / `pm2 save`) substitute that here.

---

## 8. Build & Serve the Frontend

### 8.1 Build on the server
```bash
cd /srv/school-selector/app
pnpm install
pnpm build       # produces ./dist (≈3 MB)
ls dist
```

If `pnpm build` runs out of memory (you'll see "killed"), increase swap to 4 GB temporarily, or build locally and `scp -r dist/ deploy@<SERVER_IP>:/srv/school-selector/app/`.

### 8.2 Move the build to a stable path
```bash
sudo mkdir -p /var/www/school-selector
sudo cp -r /srv/school-selector/app/dist/* /var/www/school-selector/
sudo chown -R www-data:www-data /var/www/school-selector
```

### 8.3 Configure Nginx
```bash
sudo tee /etc/nginx/sites-available/school-selector > /dev/null <<'NGINX'
server {
    listen 80 default_server;
    listen [::]:80 default_server;
    server_name _;

    root /var/www/school-selector;
    index index.html;

    # static assets — long cache
    location /assets/ {
        try_files $uri =404;
        expires 30d;
        add_header Cache-Control "public, immutable";
    }

    # API → backend
    location /api/ {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Host              $host;
        proxy_set_header X-Real-IP         $remote_addr;
        proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # auth cookies need to flow through both directions
        proxy_pass_request_headers on;
    }

    # health passthrough (handy for monitoring)
    location = /health {
        proxy_pass http://127.0.0.1:3001/health;
    }

    # SPA fallback — every unmatched route serves index.html
    location / {
        try_files $uri $uri/ /index.html;
    }

    # basic gzip
    gzip on;
    gzip_types text/plain text/css application/javascript application/json image/svg+xml;
    gzip_min_length 1024;
}
NGINX

sudo ln -sf /etc/nginx/sites-available/school-selector /etc/nginx/sites-enabled/school-selector
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx
```

### 8.4 Test
```bash
curl -I http://<SERVER_IP>/                   # 200 OK, html
curl    http://<SERVER_IP>/health             # {"status":"ok",...}
curl    http://<SERVER_IP>/api/schools | head # JSON array of schools
```

Open `http://<SERVER_IP>/` in your browser. You should see the login page.

---

## 9. Verify the Full Stack

Use the admin you migrated:

| Field | Value |
|---|---|
| URL | `http://<SERVER_IP>/login` |
| Email | `ninghsu267@qq.com` |
| Password | `imissMarcus1222!` |

Checklist:
- [ ] Login succeeds; you land on the dashboard.
- [ ] Reload the page — you stay logged in (cookie + token refresh works).
- [ ] **Schools** page lists 479 schools.
- [ ] **Applications** page lists your 80 existing applications.
- [ ] Create a new application — it appears in the list and is in the DB:
  ```bash
  docker exec -it school_tracker_db psql -U postgres -d school_tracker \
    -c "SELECT COUNT(*) FROM applications;"
  ```
- [ ] Update a status — the activity is logged in `application_activities`.

If any check fails, jump to §13 Troubleshooting.

---

## 10. Backups & Maintenance

### 10.1 Daily DB dump cron
```bash
sudo tee /usr/local/bin/school-backup.sh > /dev/null <<'SH'
#!/usr/bin/env bash
set -euo pipefail
TS=$(date +%Y%m%d-%H%M%S)
OUT=/srv/school-selector/backups/school_tracker-$TS.sql.gz
docker exec school_tracker_db pg_dump -U postgres -d school_tracker | gzip > "$OUT"
# keep last 14 days only
find /srv/school-selector/backups -name 'school_tracker-*.sql.gz' -mtime +14 -delete
SH
sudo chmod +x /usr/local/bin/school-backup.sh

# 03:15 every day
( sudo crontab -l 2>/dev/null; echo "15 3 * * * /usr/local/bin/school-backup.sh" ) | sudo crontab -
sudo crontab -l
```

Trigger it once manually to confirm it works:
```bash
sudo /usr/local/bin/school-backup.sh
ls -lh /srv/school-selector/backups/
```

### 10.2 (Optional) Push backups to Tencent COS
1. Create a private COS bucket in the HK region.
2. Install `coscmd`: `sudo pip3 install coscmd && coscmd config -a <SECRET_ID> -s <SECRET_KEY> -b <BUCKET> -r ap-hongkong`.
3. Add to the script: `coscmd upload "$OUT" backups/`.

### 10.3 Updating the app
```bash
cd /srv/school-selector/app
git pull
cd backend && npm install && npx prisma generate
sudo systemctl restart school-selector-backend
cd .. && pnpm install && pnpm build
sudo cp -r dist/* /var/www/school-selector/
sudo systemctl reload nginx   # only needed if Nginx config changed
```

### 10.4 Schema changes
```bash
cd /srv/school-selector/app/backend
npx prisma migrate deploy   # if you have migrations
# or, if you only use db push during dev:
npx prisma db push
```

---

## 11. Optional: Add HTTPS Later

You picked **no custom domain**, so HTTPS isn't strictly needed for personal/test use. When you're ready:

1. **Buy a cheap domain** (e.g. via DNSPod) — `.xyz` or `.top` from ¥10/year. HK region needs no ICP filing.
2. **Point an A record** to `<SERVER_IP>`.
3. **Issue a free DV cert** in Tencent Cloud SSL console (Let's Encrypt-equivalent), download the Nginx bundle, drop it on the server, and add a `listen 443 ssl;` server block.
4. Flip `COOKIE_SECURE=true` in `backend/.env`, restart the backend.

I can write a follow-up section for this if/when you want.

---

## 12. Estimated Monthly Cost

| Item | Approx. price |
|---|---|
| Lighthouse 2C/4G/80GB/6Mbps (HK) | **¥110-130 / month** (≈ HK$120-145) |
| Outbound traffic (within 6 Mbps cap) | included |
| (optional) COS storage for backups | < ¥5 / month for <1 GB |
| Cheap domain (if you add one later) | ¥10-50 / year |
| **Total baseline** | **~¥130 / month** |

Annual prepay typically gives a 15-20 % discount.

---

## 13. Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Browser shows blank page, devtools 404 on `/assets/...` | `dist` not copied / wrong owner | `sudo cp -r dist/* /var/www/school-selector/ && sudo chown -R www-data:www-data /var/www/school-selector` |
| `502 Bad Gateway` on `/api/*` | Backend not running | `sudo systemctl status school-selector-backend && sudo journalctl -u school-selector-backend -n 100 --no-pager` |
| Login button works but reload kicks me out | Cookie has `Secure`, dropped over HTTP | Confirm `COOKIE_SECURE=false` is set, patch ② applied, backend restarted |
| `prisma` fails: `Can't reach database server at 127.0.0.1:5432` | Postgres container not up, or password mismatch | `docker ps`, then verify the password in `/srv/school-selector/.env.docker` matches `DATABASE_URL` in backend `.env` |
| `pnpm build` killed | OOM | Add more swap (`sudo fallocate -l 4G /swapfile2 …`) or build on your Mac and rsync the `dist/` |
| CORS error in console even though same origin | Browser cached an old build | Hard reload (⌘⇧R) — the `/_/backend` path was baked into the previous bundle. Confirm `import.meta.env.PROD` branch was patched in §7.2 ③ and the page was actually rebuilt. |
| Can SSH but can't reach `http://<SERVER_IP>` | Lighthouse firewall not opened | Console → instance → 防火墙 → ensure port 80 is allowed from `0.0.0.0/0` |
| Logs in `/var/log/school-selector-backend.log` not rotating | No logrotate rule | `sudo apt-get install logrotate` then add a rule in `/etc/logrotate.d/school-selector` |

### Useful one-liners
```bash
# tail backend logs
sudo journalctl -u school-selector-backend -f

# inspect Postgres
docker exec -it school_tracker_db psql -U postgres -d school_tracker

# nginx test + reload
sudo nginx -t && sudo systemctl reload nginx

# restart everything
sudo systemctl restart school-selector-backend
docker restart school_tracker_db
sudo systemctl reload nginx
```

---

## 14. Appendix: File / Path Cheat-sheet

| Path | What lives there |
|---|---|
| `/srv/school-selector/app` | The git checkout (frontend + backend source) |
| `/srv/school-selector/pgdata` | PostgreSQL data volume (Docker bind mount) |
| `/srv/school-selector/backups` | Nightly `pg_dump` output |
| `/srv/school-selector/docker-compose.yml` | Postgres compose definition |
| `/srv/school-selector/.env.docker` | `POSTGRES_PASSWORD=…` for compose |
| `/srv/school-selector/app/backend/.env` | `DATABASE_URL`, `JWT_SECRET`, `COOKIE_SECURE`, etc. |
| `/var/www/school-selector` | Compiled frontend (`dist/`) served by Nginx |
| `/etc/nginx/sites-available/school-selector` | Nginx vhost |
| `/etc/systemd/system/school-selector-backend.service` | Backend systemd unit |
| `/var/log/school-selector-backend.log` | Backend stdout/stderr |

---

## 15. Open Questions / Decisions Deferred

These are intentional choices left open — flag any you want done differently:

1. **Source of truth for code:** I assumed you'll `git clone` from a remote (GitHub/Gitee). If the repo is local-only, switch to the rsync option in §7.1.
2. **Image registry:** Postgres image is pulled directly from Docker Hub. If pulls are slow from HK, swap to Tencent's mirror by editing `/etc/docker/daemon.json` to add `"registry-mirrors": ["https://mirror.ccs.tencentyun.com"]`.
3. **Refresh-token cookie path on HTTP:** working because `sameSite: lax` lets first-party cookies through; if you ever embed in an iframe you'll need to revisit.
4. **No external monitoring** — for a personal app this is fine; if you want pages, Tencent Cloud Monitor (云监控) can ping `/health` for free.
5. **No CI/CD** — every deploy is a manual `git pull && rebuild`. If you want this automated, we can add a GitHub Action that SSHes in and runs §10.3.

---

*Last updated: 2026-05-04*
