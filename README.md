# DI DETAILING 200

Website, online booking, Telegram notifications and admin panel for DI DETAILING 200 (G‘uzor).
Interface language: Uzbek (Latin).

Stack: Next.js 16, React 19, TypeScript, Tailwind CSS 4, Framer Motion, PostgreSQL, Prisma 7,
Zod 4, React Hook Form.

## Local setup

Needs Node.js 20.19+ (22 recommended) and PostgreSQL 14+.

```bash
npm ci
cp .env.example .env        # fill DATABASE_URL, SITE_URL, AUTH_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
npx prisma generate
npm run db:migrate          # creates the tables
npm run db:seed             # services, settings, portfolio, first administrator
npm run dev                 # http://localhost:3000   admin: /admin
```

After the first sign-in, change the password under **Sozlamalar** and remove `ADMIN_PASSWORD`
from `.env`. Seeding again never overwrites edited data.

## Deployment (one server, Docker)

1. Point your domain's DNS to the server; open ports 80 and 443.
2. `cp .env.example .env` and set `DOMAIN`, `POSTGRES_PASSWORD`, `AUTH_SECRET`, `ADMIN_EMAIL`,
   `ADMIN_PASSWORD` and the Telegram values.
3. `docker compose up -d --build` (HTTPS certificates are obtained automatically).
4. `docker compose exec app npm run db:seed`
5. `docker compose exec app npm run telegram:webhook`

Update: `git pull` (or copy new files), then `docker compose up -d --build`.

Backups (schedule daily and keep a copy off the server):

```bash
docker compose exec -T db pg_dump -U di di_detailing > backup.sql
docker compose cp app:/app/storage/uploads ./uploads-backup
```

Serverless hosts such as Vercel have no persistent disk, so admin uploads would be lost there.
Using one would require moving uploads to object storage first.

Without Docker: `npm ci && npm run build && npm run db:migrate && npm start`, behind an HTTPS
reverse proxy that sets `X-Forwarded-For`, with `TRUST_PROXY=true`.

## Telegram setup

1. In @BotFather open `@di_detailing200bot` → **API Token**. Put it in `TELEGRAM_BOT_TOKEN`.
   Never share it or commit it.
2. Keep `TELEGRAM_ADMIN_CHAT_ID=5828223008`.
3. Set `TELEGRAM_WEBHOOK_SECRET` (`openssl rand -hex 32`).
4. From the administrator's account, open the bot and press **Start** (a bot cannot message
   someone who has never started it).
5. With a public `https://` `SITE_URL`, run `npm run telegram:webhook`.

Notifications work without step 5; the status buttons need it.

**If Telegram fails**, the order is already saved. Delivery is retried in the background with
growing delays (up to 12 attempts) and can be resent from the order page. If the hosting puts the
app to sleep, also call `POST /api/cron/notifications` with `Authorization: Bearer $CRON_SECRET`
every few minutes.

## Media

Original videos: `public/media/` (`detailing.mp4`, `detailing2.mp4`, `detailing 3.mp4`).
`hero.mp4` is a muted 15-second cut of `detailing2.mp4`. Images in `public/images/` are frames
taken from these videos. New photos and videos are uploaded in the admin panel (images up to
15 MB, MP4/WEBM up to 100 MB). Videos are not re-compressed by the server, so export them at
720p or 1080p H.264 before uploading.

To replace the logo with a sharper original, overwrite `public/logo/di-detailing-logo.png`
and `public/icons/`.

## Project layout

```
src/app/(website)   public pages
src/app/admin       admin panel
src/app/api         booking, Telegram webhook, retry, upload
src/server          orders, notifications, settings, admin actions
src/lib             database, auth, validation, Telegram, i18n
prisma              schema, migration, seed
tests               unit and end-to-end tests
```

## Tests

```bash
npm run typecheck && npm test
# end-to-end: erases the given database, whose name must end in _test
npm run build && TEST_DATABASE_URL=postgresql://USER:PASS@localhost:5432/di_test npm run test:e2e
```

## Security notes

- Passwords are bcrypt hashes; sessions are signed, HTTP-only cookies, revoked on logout and
  password change. Every admin page and action checks the session against the database.
- Booking and login are rate limited in PostgreSQL. Set `TRUST_PROXY=true` only behind a proxy
  you control; otherwise limits cannot be applied per visitor.
- Uploaded images are re-encoded (removes location data); videos are checked by file signature.
- The webhook requires Telegram's secret header and accepts actions only from the administrator ID.
- The CSP allows inline scripts, which Next.js needs without per-request nonces.

## Russian language later

Public interface text is in `src/lib/i18n/uz.ts`. Adding Russian needs a `ru.ts` with the same
shape, locale routing, and Russian fields on services and portfolio entries in the database.
A few texts (privacy policy, page metadata, admin panel) are still written directly in their pages.
# di-detailing
