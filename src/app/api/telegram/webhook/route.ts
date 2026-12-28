import { NextResponse, type NextRequest } from "next/server";
import { secretMatches } from "@/lib/secret";
import { db } from "@/lib/db";
import { orderKeyboard, orderMessage, telegramCall } from "@/lib/telegram";
import { isStatus, STATUS_LABEL } from "@/lib/status";
import { changeOrderStatus } from "@/server/orders";

type Update = {
  callback_query?: {
    id: string; data?: string; from: { id: number };
    message?: { message_id: number; chat: { id: number } };
  };
  message?: { text?: string; chat: { id: number }; from?: { id: number } };
};

/** Cosmetic Telegram calls must not undo or fail a status change that is already saved. */
const quietly = (p: Promise<unknown>) => p.catch((e) => console.error("[webhook]", e.message));

export async function POST(req: NextRequest) {
  if (!secretMatches(req.headers.get("x-telegram-bot-api-secret-token"), process.env.TELEGRAM_WEBHOOK_SECRET))
    return NextResponse.json({ ok: false }, { status: 401 });

  const update = (await req.json().catch(() => null)) as Update | null;
  if (!update) return NextResponse.json({ ok: false }, { status: 400 });
  const adminId = process.env.TELEGRAM_ADMIN_CHAT_ID;
  const ok = () => NextResponse.json({ ok: true });

  if (update.message?.text?.startsWith("/start") && String(update.message.from?.id) === adminId) {
    await quietly(telegramCall("sendMessage", {
      chat_id: update.message.chat.id,
      text: "DI DETAILING boti ulandi. Yangi buyurtmalar shu yerga keladi.",
    }));
    return ok();
  }

  const q = update.callback_query;
  if (!q) return ok();
  const answer = (text: string) => quietly(telegramCall("answerCallbackQuery", { callback_query_id: q.id, text }));

  if (!adminId || String(q.from.id) !== adminId) {
    await answer("Sizda bu amal uchun ruxsat yo‘q.");
    return ok();
  }
  const [prefix, status, orderId] = (q.data ?? "").split(":");
  if (prefix !== "st" || !isStatus(status) || status === "NEW" || !orderId) {
    await answer("Noto‘g‘ri buyruq.");
    return ok();
  }

  // A database failure returns 500 so that Telegram redelivers the update.
  const result = await changeOrderStatus(orderId, status, `Telegram ${q.from.id}`);
  if (!result) {
    await answer("Buyurtma topilmadi.");
    return ok();
  }
  await answer(result.changed ? `Holat: ${STATUS_LABEL[status]}` : "Holat allaqachon shunday.");
  if (!result.changed) return ok();

  const order = await db.order.findUniqueOrThrow({
    where: { id: orderId }, include: { service: { select: { title: true } } },
  });
  if (q.message) {
    await quietly(telegramCall("editMessageText", {
      chat_id: q.message.chat.id, message_id: q.message.message_id,
      text: orderMessage(order, "G‘uzor tumani"), parse_mode: "HTML",
      reply_markup: orderKeyboard(order.id, order.status),
    }));
  }
  await quietly(telegramCall("sendMessage", {
    chat_id: adminId, text: `Buyurtma #${order.orderNumber}: ${STATUS_LABEL[order.status]}.`,
  }));
  return ok();
}
