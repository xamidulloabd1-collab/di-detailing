import { db } from "@/lib/db";
import { orderKeyboard, orderMessage, telegramCall, telegramConfigured } from "@/lib/telegram";

export const MAX_ATTEMPTS = 12;
const backoffMs = (attempt: number) => Math.min(2 ** (attempt - 1), 360) * 60_000;

/** Sends one outbox entry. Safe to call concurrently: only one caller can claim it. */
export async function deliverNotification(id: string): Promise<boolean> {
  if (!telegramConfigured()) {
    await db.notificationLog.updateMany({
      where: { id, status: { not: "SENT" } },
      data: { lastError: "Telegram sozlanmagan (TELEGRAM_BOT_TOKEN)" },
    });
    return false;
  }
  const current = await db.notificationLog.findUnique({ where: { id } });
  if (!current || current.status === "SENT") return false;
  const attempts = current.attempts + 1;
  // Claim: moving nextAttemptAt forward acts as a lease while we send.
  const claimed = await db.notificationLog.updateMany({
    where: { id, attempts: current.attempts, status: { not: "SENT" }, nextAttemptAt: { lte: new Date() } },
    data: { attempts, nextAttemptAt: new Date(Date.now() + backoffMs(attempts)) },
  });
  if (claimed.count !== 1) return false;

  try {
    const order = await db.order.findUniqueOrThrow({
      where: { id: current.orderId }, include: { service: { select: { title: true } } },
    });
    await telegramCall("sendMessage", {
      chat_id: process.env.TELEGRAM_ADMIN_CHAT_ID,
      text: orderMessage(order, "G‘uzor tumani"),
      parse_mode: "HTML",
      reply_markup: orderKeyboard(order.id, order.status),
    });
    await db.notificationLog.update({ where: { id }, data: { status: "SENT", sentAt: new Date(), lastError: null } });
    return true;
  } catch (e) {
    const lastError = (e instanceof Error ? e.message : "unknown error").slice(0, 500);
    console.error("[notification]", lastError);
    await db.notificationLog.update({ where: { id }, data: { status: "FAILED", lastError } });
    return false;
  }
}

export async function retryDueNotifications(limit = 20) {
  if (!telegramConfigured()) return { due: 0, sent: 0 };
  const due = await db.notificationLog.findMany({
    where: { status: { not: "SENT" }, attempts: { lt: MAX_ATTEMPTS }, nextAttemptAt: { lte: new Date() } },
    orderBy: { nextAttemptAt: "asc" }, take: limit, select: { id: true },
  });
  let sent = 0;
  for (const n of due) if (await deliverNotification(n.id)) sent++;
  return { due: due.length, sent };
}
