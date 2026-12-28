import "server-only";
import service from "../../service.mjs";

type ServiceInput = ReturnType<typeof service.input>;

let cached: ServiceInput | undefined;

/** The service's declared input, read once per process. */
export function appInput(): ServiceInput {
  return (cached ??= service.input());
}

export interface TelegramConfig {
  botToken?: string;
  adminChatId?: string;
}

export function telegramConfig(): TelegramConfig {
  const input = appInput();
  return {
    botToken: input.telegramBotToken?.expose(),
    adminChatId: input.telegramAdminChatId,
  };
}
