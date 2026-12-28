import "server-only";
import { headers } from "next/headers";
import { db } from "@/lib/db";

/** Fixed-window limiter kept in PostgreSQL, so it survives restarts and multiple instances. */
export async function rateLimit(key: string, limit: number, windowSec: number): Promise<boolean> {
  const now = new Date();
  const resetAt = new Date(now.getTime() + windowSec * 1000);
  const nowIso = now.toISOString();
  const resetIso = resetAt.toISOString();
  const plan = db.raw.sql`
    INSERT INTO "RateLimit" ("key", "count", "resetAt") VALUES (${key}, 1, ${resetIso})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."resetAt" < ${nowIso} THEN 1 ELSE "RateLimit"."count" + 1 END,
      "resetAt" = CASE WHEN "RateLimit"."resetAt" < ${nowIso} THEN ${resetIso} ELSE "RateLimit"."resetAt" END
    RETURNING "count"`.returnsRow({ count: { codecId: "pg/int4@1", nullable: false } }).build();
  const rows = await db.query(plan);
  return rows[0]!.count <= limit;
}

/** Client IP, only when a trusted proxy sets it. The last hop is the one the proxy appended. */
export async function clientIp(): Promise<string | null> {
  if (process.env.TRUST_PROXY !== "true") return null;
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",").pop()?.trim() || h.get("x-real-ip");
}
