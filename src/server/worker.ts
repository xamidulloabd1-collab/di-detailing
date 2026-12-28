import { retryDueNotifications } from "@/server/notifications";
import { db } from "@/lib/db";

const g = globalThis as unknown as { diWorker?: NodeJS.Timeout };

export function startRetryWorker() {
  if (g.diWorker || !process.env.DATABASE_URL) return;
  g.diWorker = setInterval(async () => {
    try {
      await retryDueNotifications();
      await db.rateLimit.deleteMany({ where: { resetAt: { lt: new Date() } } });
    } catch (e) {
      console.error("[worker]", e instanceof Error ? e.message : e);
    }
  }, 30_000);
  g.diWorker.unref();
}
