"use server";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ZodType } from "zod";
import { db } from "@/lib/db";
import { endSession, requireAdmin, startSession } from "@/lib/auth";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { isStatus } from "@/lib/status";
import { changeOrderStatus } from "@/server/orders";
import { deliverNotification } from "@/server/notifications";
import { DEFAULT_SETTINGS } from "@/server/settings";
import { orderEditSchema, passwordSchema, portfolioSchema, reviewSchema, serviceSchema, settingsSchema } from "@/lib/validation/admin";
import { Prisma } from "@/generated/prisma/client";

// Every exported function here is a public endpoint: each one authorises itself.
export type State = { ok?: string; error?: string };

const str = (f: FormData, k: string) => String(f.get(k) ?? "");

function parse<T>(schema: ZodType<T>, form: FormData): { data: T } | { error: string } {
  const r = schema.safeParse(Object.fromEntries(form));
  return r.success ? { data: r.data } : { error: [...new Set(r.error.issues.map((i) => i.message))].join(" ") };
}

function dbError(e: unknown): State {
  if (e instanceof Prisma.PrismaClientKnownRequestError) {
    if (e.code === "P2002") return { error: "Bunday nom yoki manzil allaqachon mavjud." };
    if (e.code === "P2025") return { error: "Yozuv topilmadi. Sahifani yangilang." };
    if (e.code === "P2003") return { error: "Bog‘langan yozuvlar borligi sabab amal bajarilmadi." };
  }
  console.error("[admin]", e);
  return { error: "Saqlanmadi. Qayta urinib ko‘ring." };
}

const done = (message = "Saqlandi."): State => {
  revalidatePath("/", "layout");
  return { ok: message };
};

export async function login(_: State, form: FormData): Promise<State> {
  const email = str(form, "email").trim().toLowerCase().slice(0, 200);
  const password = str(form, "password").slice(0, 200);
  const ip = await clientIp();
  const allowed = (await rateLimit(`login:ip:${ip ?? "unknown"}`, 20, 900)) && (await rateLimit(`login:email:${email}`, 8, 900));
  if (!allowed) return { error: "Juda ko‘p urinish. 15 daqiqadan keyin qayta urinib ko‘ring." };

  const admin = await db.admin.findUnique({ where: { email } });
  // Compare even when the account does not exist, so timing does not reveal it.
  const match = await bcrypt.compare(password, admin?.passwordHash ?? "$2b$12$DOCr1TanJCkyhvadNudAeOVl/zSOizPShxVuIXQSDpZteG1Rfkvm6");
  if (!admin || !match) return { error: "Email yoki parol noto‘g‘ri." };
  await startSession(admin.id, admin.tokenVersion);
  redirect("/admin/dashboard");
}

export async function logout() {
  const admin = await requireAdmin();
  await db.admin.update({ where: { id: admin.id }, data: { tokenVersion: { increment: 1 } } });
  await endSession();
  redirect("/admin/login");
}

export async function changePassword(_: State, form: FormData): Promise<State> {
  const me = await requireAdmin();
  const p = parse(passwordSchema, form);
  if ("error" in p) return p;
  if (!(await rateLimit(`password:${me.id}`, 8, 900))) return { error: "Juda ko‘p urinish. Keyinroq urinib ko‘ring." };
  const admin = await db.admin.findUniqueOrThrow({ where: { id: me.id } });
  if (!(await bcrypt.compare(p.data.current, admin.passwordHash))) return { error: "Joriy parol noto‘g‘ri." };
  const updated = await db.admin.update({
    where: { id: me.id }, data: { passwordHash: await bcrypt.hash(p.data.next, 12), tokenVersion: { increment: 1 } },
  });
  await startSession(updated.id, updated.tokenVersion);
  return { ok: "Parol o‘zgartirildi. Boshqa qurilmalardagi sessiyalar yopildi." };
}

export async function setOrderStatus(_: State, form: FormData): Promise<State> {
  const me = await requireAdmin();
  const status = str(form, "status");
  if (!isStatus(status)) return { error: "Holat noto‘g‘ri." };
  const result = await changeOrderStatus(str(form, "id"), status, me.email);
  return result ? done("Holat yangilandi.") : { error: "Buyurtma topilmadi." };
}

export async function saveOrder(_: State, form: FormData): Promise<State> {
  await requireAdmin();
  const p = parse(orderEditSchema, form);
  if ("error" in p) return p;
  try { await db.order.update({ where: { id: str(form, "id") }, data: p.data }); } catch (e) { return dbError(e); }
  return done();
}

export async function resendNotification(_: State, form: FormData): Promise<State> {
  await requireAdmin();
  const id = str(form, "id");
  await db.notificationLog.updateMany({
    where: { id, status: { not: "SENT" } }, data: { status: "PENDING", attempts: 0, nextAttemptAt: new Date() },
  });
  const sent = await deliverNotification(id);
  revalidatePath("/admin", "layout");
  return sent ? { ok: "Telegramga yuborildi." } : { error: "Yuborilmadi. Sababi quyidagi jurnalda." };
}

export async function saveService(_: State, form: FormData): Promise<State> {
  await requireAdmin();
  const p = parse(serviceSchema, form);
  if ("error" in p) return p;
  const id = str(form, "id");
  try {
    if (id) await db.service.update({ where: { id }, data: p.data });
    else {
      await db.service.create({
        data: { ...p.data, categories: { create: { slug: p.data.slug, name: p.data.title, sortOrder: p.data.sortOrder } } },
      });
    }
  } catch (e) { return dbError(e); }
  revalidatePath("/", "layout");
  if (!id) redirect("/admin/services");
  return done();
}

export async function deleteService(_: State, form: FormData): Promise<State> {
  await requireAdmin();
  const id = str(form, "id");
  if (await db.order.count({ where: { serviceId: id } }))
    return { error: "Bu xizmat bo‘yicha buyurtmalar bor, shuning uchun o‘chirib bo‘lmaydi. Uni nofaol qiling." };
  try { await db.service.delete({ where: { id } }); } catch (e) { return dbError(e); }
  revalidatePath("/", "layout");
  redirect("/admin/services");
}

export async function savePortfolio(_: State, form: FormData): Promise<State> {
  await requireAdmin();
  const p = parse(portfolioSchema, form);
  if ("error" in p) return p;
  const id = str(form, "id");
  try {
    if (id) await db.portfolioItem.update({ where: { id }, data: p.data });
    else await db.portfolioItem.create({ data: p.data });
  } catch (e) { return dbError(e); }
  revalidatePath("/", "layout");
  if (!id) redirect("/admin/portfolio");
  return done();
}

export async function deletePortfolio(_: State, form: FormData): Promise<State> {
  await requireAdmin();
  try { await db.portfolioItem.delete({ where: { id: str(form, "id") } }); } catch (e) { return dbError(e); }
  revalidatePath("/", "layout");
  redirect("/admin/portfolio");
}

export async function addCategory(_: State, form: FormData): Promise<State> {
  await requireAdmin();
  const name = str(form, "name").trim();
  const slug = name.toLowerCase().replace(/[‘’'`ʻʼ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);
  if (name.length < 2 || name.length > 80 || !slug) return { error: "Kategoriya nomini lotin harflarida yozing." };
  try {
    await db.portfolioCategory.create({ data: { name, slug, serviceId: str(form, "serviceId") || null, sortOrder: 100 } });
  } catch (e) { return dbError(e); }
  return done("Kategoriya qo‘shildi.");
}

export async function deleteCategory(_: State, form: FormData): Promise<State> {
  await requireAdmin();
  try { await db.portfolioCategory.delete({ where: { id: str(form, "id") } }); } catch (e) { return dbError(e); }
  return done("Kategoriya o‘chirildi.");
}

export async function saveReview(_: State, form: FormData): Promise<State> {
  await requireAdmin();
  const p = parse(reviewSchema, form);
  if ("error" in p) return p;
  const id = str(form, "id");
  try {
    if (id) await db.review.update({ where: { id }, data: p.data });
    else await db.review.create({ data: p.data });
  } catch (e) { return dbError(e); }
  return done();
}

export async function deleteReview(_: State, form: FormData): Promise<State> {
  await requireAdmin();
  try { await db.review.delete({ where: { id: str(form, "id") } }); } catch (e) { return dbError(e); }
  return done("O‘chirildi.");
}

export async function saveSettings(_: State, form: FormData): Promise<State> {
  await requireAdmin();
  const p = parse(settingsSchema, form);
  if ("error" in p) return p;
  try {
    await db.businessSettings.upsert({ where: { id: 1 }, update: p.data, create: { ...DEFAULT_SETTINGS, ...p.data, id: 1 } });
  } catch (e) { return dbError(e); }
  return done();
}
