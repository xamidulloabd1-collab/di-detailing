"use server";
import bcrypt from "bcryptjs";
import { and } from "@prisma/orm-postgres/orm-client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ZodType } from "zod";
import { db, isForeignKeyViolation, isUniqueViolation } from "@/lib/db";
import { endSession, requireAdmin, startSession } from "@/lib/auth";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { isStatus } from "@/lib/status";
import { changeOrderStatus } from "@/server/orders";
import { deliverNotification } from "@/server/notifications";
import { DEFAULT_SETTINGS } from "@/server/settings";
import { orderEditSchema, passwordSchema, portfolioSchema, reviewSchema, serviceSchema, settingsSchema } from "@/lib/validation/admin";

// Every exported function here is a public endpoint: each one authorises itself.
export type State = { ok?: string; error?: string };

const str = (f: FormData, k: string) => String(f.get(k) ?? "");

function parse<T>(schema: ZodType<T>, form: FormData): { data: T } | { error: string } {
  const r = schema.safeParse(Object.fromEntries(form));
  return r.success ? { data: r.data } : { error: [...new Set(r.error.issues.map((i) => i.message))].join(" ") };
}

function dbError(e: unknown): State {
  if (isUniqueViolation(e)) return { error: "Bunday nom yoki manzil allaqachon mavjud." };
  if (isForeignKeyViolation(e)) return { error: "Bog‘langan yozuvlar borligi sabab amal bajarilmadi." };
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

  const admin = await db.orm.public.Admin.where({ email }).first();
  // Compare even when the account does not exist, so timing does not reveal it.
  const match = await bcrypt.compare(password, admin?.passwordHash ?? "$2b$12$DOCr1TanJCkyhvadNudAeOVl/zSOizPShxVuIXQSDpZteG1Rfkvm6");
  if (!admin || !match) return { error: "Email yoki parol noto‘g‘ri." };
  await startSession(admin.id, admin.tokenVersion);
  redirect("/admin/dashboard");
}

export async function logout() {
  const admin = await requireAdmin();
  await db.orm.public.Admin.where({ id: admin.id }).updateFirst((m, tools) => ({
    tokenVersion: tools.fns.raw`${m.tokenVersion} + 1`.returns("pg/int4@1"),
  }));
  await endSession();
  redirect("/admin/login");
}

export async function changePassword(_: State, form: FormData): Promise<State> {
  const me = await requireAdmin();
  const p = parse(passwordSchema, form);
  if ("error" in p) return p;
  if (!(await rateLimit(`password:${me.id}`, 8, 900))) return { error: "Juda ko‘p urinish. Keyinroq urinib ko‘ring." };
  const admin = await db.orm.public.Admin.firstOrThrow({ id: me.id });
  if (!(await bcrypt.compare(p.data.current, admin.passwordHash))) return { error: "Joriy parol noto‘g‘ri." };
  const nextHash = await bcrypt.hash(p.data.next, 12);
  const updated = await db.orm.public.Admin.where({ id: me.id }).updateFirst((m, tools) => ({
    passwordHash: nextHash,
    tokenVersion: tools.fns.raw`${m.tokenVersion} + 1`.returns("pg/int4@1"),
  }));
  await startSession(updated!.id, updated!.tokenVersion);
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
  try {
    const updated = await db.orm.public.Order.where({ id: str(form, "id") }).updateFirst(p.data);
    if (!updated) return { error: "Yozuv topilmadi. Sahifani yangilang." };
  } catch (e) { return dbError(e); }
  return done();
}

export async function resendNotification(_: State, form: FormData): Promise<State> {
  await requireAdmin();
  const id = str(form, "id");
  await db.orm.public.NotificationLog
    .where((n) => and(n.id.eq(id), n.status.neq("SENT")))
    .updateAll({ status: "PENDING", attempts: 0, nextAttemptAt: new Date() });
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
    if (id) await db.orm.public.Service.where({ id }).updateFirst(p.data);
    else {
      await db.orm.public.Service.create({
        ...p.data,
        categories: (c) => c.create([{ slug: p.data.slug, name: p.data.title, sortOrder: p.data.sortOrder }]),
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
  const orders = await db.orm.public.Order.where({ serviceId: id }).aggregate((a) => ({ total: a.count() }));
  if (orders.total > 0)
    return { error: "Bu xizmat bo‘yicha buyurtmalar bor, shuning uchun o‘chirib bo‘lmaydi. Uni nofaol qiling." };
  try {
    const deleted = await db.orm.public.Service.where({ id }).deleteFirst();
    if (!deleted) return { error: "Yozuv topilmadi. Sahifani yangilang." };
  } catch (e) { return dbError(e); }
  revalidatePath("/", "layout");
  redirect("/admin/services");
}

export async function savePortfolio(_: State, form: FormData): Promise<State> {
  await requireAdmin();
  const p = parse(portfolioSchema, form);
  if ("error" in p) return p;
  const id = str(form, "id");
  try {
    if (id) {
      const updated = await db.orm.public.PortfolioItem.where({ id }).updateFirst(p.data);
      if (!updated) return { error: "Yozuv topilmadi. Sahifani yangilang." };
    } else await db.orm.public.PortfolioItem.create(p.data);
  } catch (e) { return dbError(e); }
  revalidatePath("/", "layout");
  if (!id) redirect("/admin/portfolio");
  return done();
}

export async function deletePortfolio(_: State, form: FormData): Promise<State> {
  await requireAdmin();
  try {
    const deleted = await db.orm.public.PortfolioItem.where({ id: str(form, "id") }).deleteFirst();
    if (!deleted) return { error: "Yozuv topilmadi. Sahifani yangilang." };
  } catch (e) { return dbError(e); }
  revalidatePath("/", "layout");
  redirect("/admin/portfolio");
}

export async function addCategory(_: State, form: FormData): Promise<State> {
  await requireAdmin();
  const name = str(form, "name").trim();
  const slug = name.toLowerCase().replace(/[‘’'`ʻʼ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);
  if (name.length < 2 || name.length > 80 || !slug) return { error: "Kategoriya nomini lotin harflarida yozing." };
  try {
    await db.orm.public.PortfolioCategory.create({ name, slug, serviceId: str(form, "serviceId") || null, sortOrder: 100 });
  } catch (e) { return dbError(e); }
  return done("Kategoriya qo‘shildi.");
}

export async function deleteCategory(_: State, form: FormData): Promise<State> {
  await requireAdmin();
  try {
    const deleted = await db.orm.public.PortfolioCategory.where({ id: str(form, "id") }).deleteFirst();
    if (!deleted) return { error: "Yozuv topilmadi. Sahifani yangilang." };
  } catch (e) { return dbError(e); }
  return done("Kategoriya o‘chirildi.");
}

export async function saveReview(_: State, form: FormData): Promise<State> {
  await requireAdmin();
  const p = parse(reviewSchema, form);
  if ("error" in p) return p;
  const id = str(form, "id");
  try {
    if (id) {
      const updated = await db.orm.public.Review.where({ id }).updateFirst(p.data);
      if (!updated) return { error: "Yozuv topilmadi. Sahifani yangilang." };
    } else await db.orm.public.Review.create(p.data);
  } catch (e) { return dbError(e); }
  return done();
}

export async function deleteReview(_: State, form: FormData): Promise<State> {
  await requireAdmin();
  try {
    const deleted = await db.orm.public.Review.where({ id: str(form, "id") }).deleteFirst();
    if (!deleted) return { error: "Yozuv topilmadi. Sahifani yangilang." };
  } catch (e) { return dbError(e); }
  return done("O‘chirildi.");
}

export async function saveSettings(_: State, form: FormData): Promise<State> {
  await requireAdmin();
  const p = parse(settingsSchema, form);
  if ("error" in p) return p;
  try {
    await db.orm.public.BusinessSettings.upsert({
      create: { ...DEFAULT_SETTINGS, ...p.data, id: 1 },
      update: p.data,
      conflictOn: ["id"],
    });
  } catch (e) { return dbError(e); }
  return done();
}
