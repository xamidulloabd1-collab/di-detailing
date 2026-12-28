// The app root: the database, the platform variables the user sets, and the
// one Next.js service, wired as the deploy provisions them.
import { appRoot } from "@prisma/composer";
import { variable } from "@prisma/composer-prisma-cloud";
import { postgres } from "@prisma/composer-prisma-cloud/orm";
import service, { catalogData } from "./service.mjs";

export default appRoot("di-detailing", ({ provision }) => {
  const db = provision(
    postgres({
      name: "database",
      contract: catalogData,
      config: "./prisma.config.ts",
      targetRef: "@contract",
    }),
  );

  const authSecret = provision(variable.secret({ name: "AUTH_SECRET" })); // Signs admin session tokens (JWT).
  const telegramBotToken = provision(variable.secret({ name: "TELEGRAM_BOT_TOKEN" })); // Sends Telegram notifications through the bot API.
  const telegramAdminChatId = provision(variable({ name: "TELEGRAM_ADMIN_CHAT_ID" })); // Telegram chat id that receives order notifications.
  const telegramWebhookSecret = provision(variable.secret({ name: "TELEGRAM_WEBHOOK_SECRET" })); // Authenticates Telegram webhook requests.
  const cronSecret = provision(variable.secret({ name: "CRON_SECRET" })); // Protects the /api/cron/notifications endpoint.

  provision(service, {
    deps: { db },
    input: { authSecret, telegramBotToken, telegramAdminChatId, telegramWebhookSecret, cronSecret },
  });
});
