// Type declarations for service.mjs, so the app's TypeScript can import it.
import type { PostgresClient } from "@prisma/orm-postgres/runtime";
import type { Contract } from "./src/prisma/contract";

export type DbBinding = {
  url: string;
  client: PostgresClient<Contract>;
};

export type SecretBox = { expose(): string };

export type ServiceInput = {
  authSecret: SecretBox;
  telegramBotToken?: SecretBox;
  telegramAdminChatId?: string;
  telegramWebhookSecret?: SecretBox;
  cronSecret?: SecretBox;
};

declare const service: {
  load(): { db: DbBinding };
  input(): ServiceInput;
  port(): number;
};

export default service;
