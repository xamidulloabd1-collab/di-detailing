import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { appInput } from "@/lib/config";
import { SESSION_COOKIE, SESSION_SECONDS, readSession, signSession } from "@/lib/session";

export const getAdmin = cache(async () => {
  const session = await readSession((await cookies()).get(SESSION_COOKIE)?.value, appInput().authSecret.expose());
  if (!session) return null;
  const admin = await db.orm.public.Admin.first({ id: session.adminId });
  if (!admin || admin.tokenVersion !== session.version) return null;
  return { id: admin.id, email: admin.email };
});

/** Call at the top of every admin page and every admin action. */
export async function requireAdmin() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

export async function startSession(adminId: string, version: number) {
  (await cookies()).set(SESSION_COOKIE, await signSession(adminId, version, appInput().authSecret.expose()), {
    httpOnly: true,
    // Plain-http localhost is the only case where the cookie is not marked Secure.
    secure: !/^http:\/\/(localhost|127\.)/.test(process.env.SITE_URL ?? ""),
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}
