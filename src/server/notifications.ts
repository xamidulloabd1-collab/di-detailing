import { and } from "@prisma/orm-postgres/orm-client";
import { db } from "@/lib/db";
import { telegramCall, telegramConfigured, orderKeyboard, orderMessage, type TelegramConfig } from "@/lib/telegram";
import { telegramConfig } from "@/lib/config";

export const MAX_ATTEMPTS = 12;
const backoffMs = (attempt: number) => Math.min(2 ** (attempt - 1), 360) * 60_000;

/** Sends one outbox entry. Safe to call concurrently: only one caller can claim it. */
export async function deliverNotification(id: string, cfg: TelegramConfig = telegramConfig()): Promise<boolean> {
  if (!telegramConfigured(cfg)) {
    await db.orm.public.NotificationLog
      .where((n) => and(n.id.eq(id), n.status.neq("SENT")))
      .updateAll({ lastError: "Telegram sozlanmagan (TELEGRAM_BOT_TOKEN)" });
    return false;
  }
  const current = await db.orm.public.NotificationLog.first({ id });
  if (!current || current.status === "SENT") return false;
  const attempts = current.attempts + 1;
  // Claim: moving nextAttemptAt forward acts as a lease while we send.
  const claimed = await db.orm.public.NotificationLog
    .where((n) => and(n.id.eq(id), n.attempts.eq(current.attempts), n.status.neq("SENT"), n.nextAttemptAt.lte(new Date())))
    .updateAndCount({ attempts, nextAttemptAt: new Date(Date.now() + backoffMs(attempts)) });
  if (claimed !== 1) return false;

  try {
    const order = await db.orm.public.Order
      .include("service", (s) => s.select("title"))
      .firstOrThrow({ id: current.orderId });
    await telegramCall("sendMessage", {
      chat_id: cfg.adminChatId,
      text: orderMessage({ ...order, service: order.service ?? { title: "" } }, "G‘uzor tumani"),
      parse_mode: "HTML",
      reply_markup: orderKeyboard(order.id, order.status),
    }, cfg);
    await db.orm.public.NotificationLog.where({ id }).updateFirst({ status: "SENT", sentAt: new Date(), lastError: null });
    return true;
  } catch (e) {
    const lastError = (e instanceof Error ? e.message : "unknown error").slice(0, 500);
    console.error("[notification]", lastError);
    await db.orm.public.NotificationLog.where({ id }).updateFirst({ status: "FAILED", lastError });
    return false;
  }
}

export async function retryDueNotifications(limit = 20) {
  if (!telegramConfigured(telegramConfig())) return { due: 0, sent: 0 };
  const due = await db.orm.public.NotificationLog
    .where((n) => and(n.status.neq("SENT"), n.attempts.lt(MAX_ATTEMPTS), n.nextAttemptAt.lte(new Date())))
    .orderBy((n) => n.nextAttemptAt.asc())
    .limit(limit)
    .select("id")
    .all();
  let sent = 0;
  for (const n of due) if (await deliverNotification(n.id)) sent++;
  return { due: due.length, sent };
}
