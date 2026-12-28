// The service declaration of the app: its database dependency, its declared
// input (platform variables wired by module.mjs), and the Next.js build.
import { compute } from "@prisma/composer-prisma-cloud";
import nextjsBuild from "@prisma/composer/nextjs";
import { field, secretString } from "@prisma/composer/arktype";
import { type } from "arktype";
import { dataContract, postgres } from "@prisma/composer-prisma-cloud/orm";
import contractJson from "./src/prisma/contract.json" with { type: "json" };

/** The emitted data contract, shared by the database resource and this dependency. */
export const catalogData = dataContract(contractJson);

const input = type({
  // Signs admin session tokens (JWT).
  authSecret: secretString(),
  // Sends Telegram notifications through the bot API (optional: the app degrades without it).
  "telegramBotToken?": secretString(),
  // Telegram chat id that receives order notifications.
  "telegramAdminChatId?": field(type("string")),
  // Authenticates Telegram webhook requests.
  "telegramWebhookSecret?": secretString(),
  // Protects the /api/cron/notifications endpoint.
  "cronSecret?": secretString(),
});

export default compute({
  name: "web",
  deps: { db: postgres(catalogData) },
  input,
  build: nextjsBuild({ module: import.meta.url, appDir: "." }),
});
