import "dotenv/config";
import { telegramCall } from "../src/lib/telegram";

const { SITE_URL, TELEGRAM_WEBHOOK_SECRET } = process.env;
if (!SITE_URL?.startsWith("https://")) throw new Error("SITE_URL must be a public https:// address");
if (!TELEGRAM_WEBHOOK_SECRET || !/^[A-Za-z0-9_-]{16,256}$/.test(TELEGRAM_WEBHOOK_SECRET))
  throw new Error("TELEGRAM_WEBHOOK_SECRET: 16-256 characters, A-Z a-z 0-9 _ -");

await telegramCall("setWebhook", {
  url: `${SITE_URL.replace(/\/$/, "")}/api/telegram/webhook`,
  secret_token: TELEGRAM_WEBHOOK_SECRET,
  allowed_updates: ["message", "callback_query"],
}, { botToken: process.env.TELEGRAM_BOT_TOKEN });
console.log("Webhook registered.");
