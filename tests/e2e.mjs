// End-to-end test of the production build. DESTROYS the database it is given, so the
// database name must end in "_test".   Usage: TEST_DATABASE_URL=... npm run build && npm run test:e2e
import { spawn, execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { readFileSync, rmSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { SignJWT } from "jose";
import assert from "node:assert/strict";
import pg from "pg";

const url = process.env.TEST_DATABASE_URL;
if (!url || !new URL(url).pathname.endsWith("_test")) throw new Error("Set TEST_DATABASE_URL to a database whose name ends in _test");
const PORT = 3100, TG = 3101, BASE = `http://localhost:${PORT}`;
const env = {
  ...process.env, DATABASE_URL: url, SITE_URL: BASE, AUTH_SECRET: "e".repeat(48), TRUST_PROXY: "true",
  TELEGRAM_BOT_TOKEN: "123:TEST", TELEGRAM_ADMIN_CHAT_ID: "5828223008", TELEGRAM_WEBHOOK_SECRET: "hook-secret-for-tests",
  TELEGRAM_API_BASE: `http://localhost:${TG}`, CRON_SECRET: "cron-test", UPLOAD_DIR: "./storage/test-uploads",
  ADMIN_EMAIL: "admin@example.test", ADMIN_PASSWORD: "E2e-Only-Password-1",
};

const sql = new pg.Client({ connectionString: url });
await sql.connect();
await sql.query("DROP SCHEMA public CASCADE; CREATE SCHEMA public");
await sql.query(readFileSync("prisma/migrations/20261228000000_init/migration.sql", "utf8"));
execFileSync("npx", ["tsx", "prisma/seed.ts"], { env, stdio: "ignore" });
const q = async (text, params) => (await sql.query(text, params)).rows;

let telegramUp = true;
const sent = [];
const telegram = createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    res.setHeader("content-type", "application/json");
    if (!telegramUp) { res.statusCode = 502; return res.end('{"ok":false,"description":"down"}'); }
    sent.push({ method: req.url.split("/").pop(), body: JSON.parse(body) });
    res.end('{"ok":true}');
  });
}).listen(TG);

const server = spawn("node_modules/.bin/next", ["start", "-p", String(PORT)], { env, stdio: ["ignore", "ignore", "pipe"] });
let serverLog = "";
server.stderr.on("data", (d) => (serverLog += d));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (let i = 0; i < 100; i++) { try { await fetch(`${BASE}/privacy`); break; } catch { await sleep(200); } }

let passed = 0;
async function step(name, fn) { await fn(); passed++; console.log("  ok", name); }

const service = (await q(`SELECT id FROM "Service" WHERE slug='keramik-qoplama'`))[0].id;
let ip = 0;
const book = (over = {}, headers = {}) => fetch(`${BASE}/api/bookings`, {
  method: "POST",
  headers: { "content-type": "application/json", origin: BASE, "x-forwarded-for": `10.0.0.${++ip}`, ...headers },
  body: JSON.stringify({ customerName: "Test Mijoz", customerPhone: "90 123 45 67", serviceId: service, message: "Nexia 3", idempotencyKey: randomUUID(), ...over }),
}).then(async (r) => ({ status: r.status, ...(await r.json()) }));
const hook = (update, secret = env.TELEGRAM_WEBHOOK_SECRET) => fetch(`${BASE}/api/telegram/webhook`, {
  method: "POST", headers: { "content-type": "application/json", "x-telegram-bot-api-secret-token": secret }, body: JSON.stringify(update),
});
const press = (status, orderId, from = 5828223008) => ({ callback_query: { id: "cb", data: `st:${status}:${orderId}`, from: { id: from }, message: { message_id: 1, chat: { id: from } } } });
const orderCount = async () => Number((await q(`SELECT count(*) FROM "Order"`))[0].count);

try {
  await step("public pages, sitemap, robots and security headers", async () => {
    for (const p of ["/", "/services", "/services/shumoizolyatsiya", "/portfolio", "/portfolio?type=VIDEO", "/about", "/contact", "/booking?service=keramik-qoplama", "/privacy", "/sitemap.xml", "/robots.txt", "/media/hero.mp4"])
      assert.equal((await fetch(BASE + p)).status, 200, p);
    assert.equal((await fetch(`${BASE}/services/yo-q`)).status, 404);
    const r = await fetch(BASE);
    assert.match(r.headers.get("content-security-policy"), /frame-ancestors 'none'/);
    assert.equal(r.headers.get("x-content-type-options"), "nosniff");
    const html = await r.text();
    assert.ok(html.includes("Narxni aniqlash uchun bog‘laning."));
    assert.ok(html.includes("Ish vaqti oldindan kelishiladi."));
    assert.ok(!html.includes("openingHours"));
  });

  await step("booking is validated on the server", async () => {
    const r = await book({ customerName: "A", customerPhone: "123", serviceId: "" });
    assert.equal(r.status, 422);
    assert.deepEqual(Object.keys(r.fields).sort(), ["customerName", "customerPhone", "serviceId"]);
    assert.equal((await book({}, { origin: "https://evil.example" })).status, 403);
    assert.equal((await book({ serviceId: "missing" })).status, 422);
    assert.equal((await book({ website: "spam" })).ok, true);
    assert.equal(await orderCount(), 0);
  });

  let first;
  await step("order #1001 is stored and Telegram is notified with four buttons", async () => {
    const key = randomUUID();
    const r = await book({ idempotencyKey: key });
    assert.equal(r.orderNumber, 1001);
    await sleep(500);
    [first] = await q(`SELECT * FROM "Order"`);
    assert.equal(first.customerPhone, "+998901234567");
    assert.equal(sent.at(-1).body.chat_id, "5828223008");
    assert.equal(sent.at(-1).body.reply_markup.inline_keyboard.length, 4);
    assert.equal((await q(`SELECT status FROM "NotificationLog"`))[0].status, "SENT");
    assert.equal((await book({ idempotencyKey: key })).orderNumber, 1001);
    assert.equal((await book()).orderNumber, 1001);
    assert.equal(await orderCount(), 1);
  });

  await step("parallel double submit creates one order", async () => {
    const results = await Promise.all([1, 2, 3, 4].map(() => book({ customerPhone: "901112233" })));
    assert.equal(new Set(results.map((r) => r.orderNumber)).size, 1);
    assert.equal(await orderCount(), 2);
  });

  await step("Telegram outage keeps the order; retry delivers it", async () => {
    telegramUp = false;
    const r = await book({ customerPhone: "902223344" });
    assert.equal(r.ok, true);
    await sleep(800);
    const [n] = await q(`SELECT n.* FROM "NotificationLog" n JOIN "Order" o ON o.id=n."orderId" WHERE o."orderNumber"=$1`, [r.orderNumber]);
    assert.equal(n.status, "FAILED");
    assert.ok(!n.lastError.includes("123:TEST"));
    telegramUp = true;
    await q(`UPDATE "NotificationLog" SET "nextAttemptAt" = now() - interval '1 day' WHERE id=$1`, [n.id]);
    const cron = (token) => fetch(`${BASE}/api/cron/notifications`, { method: "POST", headers: { authorization: `Bearer ${token}` } });
    assert.equal((await cron("wrong")).status, 401);
    assert.equal((await (await cron("cron-test")).json()).sent, 1);
  });

  await step("webhook rejects bad secrets and other users", async () => {
    assert.equal((await hook(press("CONFIRMED", first.id), "wrong")).status, 401);
    assert.equal((await hook(press("CONFIRMED", first.id, 111))).status, 200);
    assert.equal((await q(`SELECT status FROM "Order" WHERE id=$1`, [first.id]))[0].status, "NEW");
  });

  await step("administrator buttons change status and record history", async () => {
    for (const s of ["CONFIRMED", "IN_PROGRESS", "IN_PROGRESS", "COMPLETED"]) assert.equal((await hook(press(s, first.id))).status, 200);
    assert.equal((await q(`SELECT status FROM "Order" WHERE id=$1`, [first.id]))[0].status, "COMPLETED");
    const h = await q(`SELECT "toStatus" FROM "OrderStatusHistory" WHERE "orderId"=$1 ORDER BY "createdAt"`, [first.id]);
    assert.deepEqual(h.map((x) => x.toStatus), ["NEW", "CONFIRMED", "IN_PROGRESS", "COMPLETED"]);
    assert.ok(sent.some((m) => m.method === "sendMessage" && m.body.text.includes("Buyurtma #1001: Yakunlangan")));
    assert.equal((await hook(press("CANCELLED", "nope"))).status, 200);
  });

  await step("rate limit stops floods", async () => {
    let last;
    for (let i = 0; i < 9; i++) last = await book({ customerPhone: `9033344${10 + i}` }, { "x-forwarded-for": "10.9.9.9" });
    assert.equal(last.status, 429);
  });

  await step("admin routes, uploads and forged cookies are refused", async () => {
    for (const p of ["/admin", "/admin/dashboard", "/admin/orders", "/admin/settings"]) {
      for (const cookie of ["", "di_session=forged.token.value"]) {
        const r = await fetch(BASE + p, { redirect: "manual", headers: { cookie } });
        assert.equal(r.status, 307, p);
        assert.ok(r.headers.get("location").endsWith("/admin/login"));
      }
    }
    const fd = new FormData();
    fd.set("kind", "image"); fd.set("file", new Blob(["x"]), "a.png");
    assert.equal((await fetch(`${BASE}/api/admin/upload`, { method: "POST", headers: { origin: BASE }, body: fd })).status, 401);
    assert.equal((await fetch(`${BASE}/uploads/..%2F..%2F.env`)).status, 404);
  });
  await step("signed-in uploads still reject disguised files", async () => {
    const [admin] = await q(`SELECT id, "tokenVersion" FROM "Admin"`);
    const token = await new SignJWT({ v: admin.tokenVersion }).setProtectedHeader({ alg: "HS256" }).setSubject(admin.id)
      .setExpirationTime("5m").sign(new TextEncoder().encode(env.AUTH_SECRET));
    for (const kind of ["image", "video"]) {
      const fd = new FormData();
      fd.set("kind", kind); fd.set("file", new Blob(["<script>alert(1)</script>"], { type: `${kind}/mp4` }), "a.mp4");
      const r = await fetch(`${BASE}/api/admin/upload`, { method: "POST", headers: { origin: BASE, cookie: `di_session=${token}` }, body: fd });
      assert.equal(r.status, 400, kind);
    }
  });

  await step("background worker retries without any external scheduler", async () => {
    telegramUp = false;
    const r = await book({ customerPhone: "905556677" });
    await sleep(800);
    telegramUp = true;
    const status = async () => (await q(`SELECT n.status FROM "NotificationLog" n JOIN "Order" o ON o.id=n."orderId" WHERE o."orderNumber"=$1`, [r.orderNumber]))[0].status;
    assert.equal(await status(), "FAILED");
    await q(`UPDATE "NotificationLog" SET "nextAttemptAt" = now() - interval '1 day'`);
    for (let i = 0; i < 40 && (await status()) !== "SENT"; i++) await sleep(1000);
    assert.equal(await status(), "SENT");
  });
  console.log(`\n${passed} scenarios passed`);
} catch (e) {
  console.error(e, "\n--- server log ---\n" + serverLog.slice(-3000));
  process.exitCode = 1;
} finally {
  server.kill();
  telegram.close();
  await sql.end();
  rmSync("storage/test-uploads", { recursive: true, force: true });
}
