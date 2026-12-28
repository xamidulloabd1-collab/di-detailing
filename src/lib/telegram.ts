import { ORDER_STATUSES, STATUS_LABEL, type Status } from "./status";
import { formatPhone } from "./phone";

export interface TelegramConfig {
  botToken?: string;
  adminChatId?: string;
  webhookSecret?: string;
}

export const telegramConfigured = (cfg: TelegramConfig) =>
  Boolean(cfg.botToken && cfg.adminChatId);

export async function telegramCall(method: string, body: Record<string, unknown>, cfg: TelegramConfig) {
  const token = cfg.botToken;
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN is not set");
  // TELEGRAM_API_BASE exists only so tests can point at a local stand-in.
  const base = process.env.TELEGRAM_API_BASE ?? "https://api.telegram.org";
  let res: Response;
  try {
    res = await fetch(`${base}/bot${token}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    });
  } catch (e) {
    // Never surface the request URL: it contains the token.
    throw new Error(`Telegram ${method}: network error (${e instanceof Error ? e.name : "unknown"})`);
  }
  const json = (await res.json().catch(() => null)) as { ok?: boolean; description?: string } | null;
  if (!json?.ok) throw new Error(`Telegram ${method}: ${res.status} ${json?.description ?? ""}`.trim());
}

export const escapeHtml = (s: string) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

export type OrderForMessage = {
  id: string; orderNumber: number; customerName: string; customerPhone: string;
  message: string | null; status: Status; service: { title: string };
};

const LINE = "━━━━━━━━━━━━━━━━━━";

export function orderMessage(o: OrderForMessage, area: string) {
  return [
    "🚗 <b>DI DETAILING — YANGI BUYURTMA</b>", "", LINE, "",
    `🆔 Buyurtma: #${o.orderNumber}`, "",
    `👤 Mijoz: ${escapeHtml(o.customerName)}`, "",
    `📞 Telefon: ${formatPhone(o.customerPhone)}`, "",
    `🛠 Xizmat: ${escapeHtml(o.service.title)}`, "",
    "📝 Izoh:", o.message ? escapeHtml(o.message) : "—", "",
    `📍 Hudud: ${escapeHtml(area)}`, "",
    `📊 Holat: ${STATUS_LABEL[o.status].toUpperCase()}`, "", LINE,
  ].join("\n");
}

const BUTTON: Record<Exclude<Status, "NEW">, string> = {
  CONFIRMED: "✅ Buyurtmani tasdiqlash",
  IN_PROGRESS: "🔄 Jarayonda",
  COMPLETED: "🏁 Yakunlandi",
  CANCELLED: "❌ Bekor qilish",
};

export function orderKeyboard(orderId: string, current: Status) {
  return {
    inline_keyboard: ORDER_STATUSES.filter((s): s is Exclude<Status, "NEW"> => s !== "NEW" && s !== current)
      .map((s) => [{ text: BUTTON[s], callback_data: `st:${s}:${orderId}` }]),
  };
}
