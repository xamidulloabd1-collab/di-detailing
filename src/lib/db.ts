import type { PostgresClient } from "@prisma/orm-postgres/runtime";
import type { Contract } from "../prisma/contract";
import service from "../../service.mjs";

export type DbClient = PostgresClient<Contract>;

function isSqlError(e: unknown): e is { kind: "sql_query"; sqlState?: string } {
  return typeof e === "object" && e !== null && (e as { kind?: unknown }).kind === "sql_query";
}

/** Unique-constraint violation (was Prisma error P2002). */
export function isUniqueViolation(e: unknown): boolean {
  return isSqlError(e) && e.sqlState === "23505";
}

/** Foreign-key violation (was Prisma error P2003). */
export function isForeignKeyViolation(e: unknown): boolean {
  return isSqlError(e) && e.sqlState === "23503";
}

// Created on first use so that `next build` works without the runtime environment.
let client: DbClient | undefined;

export const db: DbClient = new Proxy({} as DbClient, {
  get(_t, prop) {
    const c = (client ??= service.load().db.client);
    const value = Reflect.get(c, prop);
    return typeof value === "function" ? value.bind(c) : value;
  },
});
