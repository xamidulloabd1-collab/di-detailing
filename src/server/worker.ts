import { retryDueNotifications } from "@/server/notifications";
import { db } from "@/lib/db";

const g = globalThis as unknown as { diWorker?: NodeJS.Timeout };

export function startRetryWorker() {
  if (g.diWorker) return;
  g.diWorker = setInterval(async () => {
    try {
      await retryDueNotifications();
      await db.orm.public.RateLimit
        .where((r) => r.resetAt.lt(new Date()))
        .deleteAll();
    } catch (e) {
      console.error("[worker]", e instanceof Error ? e.message : e);
    }
  }, 30_000);
  g.diWorker.unref();
}
