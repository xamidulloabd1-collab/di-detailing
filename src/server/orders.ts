import { db } from "@/lib/db";
import { normalizeUzPhone } from "@/lib/phone";
import type { BookingInput } from "@/lib/validation/booking";
import type { Status } from "@/lib/status";
import { Prisma } from "@/generated/prisma/client";

const DUPLICATE_WINDOW_MS = 5 * 60_000;

export class UnknownServiceError extends Error {}

/** Persists the order and its notification atomically, before anything is sent. */
export async function createOrder(input: BookingInput) {
  const phone = normalizeUzPhone(input.customerPhone)!;
  const service = await db.service.findFirst({ where: { id: input.serviceId, isActive: true } });
  if (!service) throw new UnknownServiceError();

  try {
    return await db.$transaction(async (tx) => {
      // Serialise submissions from one phone so two parallel clicks cannot both insert.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${phone}))`;
      const existing = await tx.order.findFirst({
        where: {
          OR: [
            { idempotencyKey: input.idempotencyKey },
            { customerPhone: phone, serviceId: service.id, status: "NEW",
              createdAt: { gte: new Date(Date.now() - DUPLICATE_WINDOW_MS) } },
          ],
        },
      });
      if (existing) return { orderNumber: existing.orderNumber, notificationId: null };

      // The first name given for a number is kept; each order keeps its own snapshot.
      const customer = await tx.customer.upsert({
        where: { phone }, update: {}, create: { phone, name: input.customerName },
      });
      const order = await tx.order.create({
        data: {
          idempotencyKey: input.idempotencyKey, customerName: input.customerName, customerPhone: phone,
          customerId: customer.id, serviceId: service.id, message: input.message || null,
          history: { create: { toStatus: "NEW", changedBy: "Sayt" } },
          notifications: { create: {} },
        },
        include: { notifications: true },
      });
      return { orderNumber: order.orderNumber, notificationId: order.notifications[0]!.id };
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      const existing = await db.order.findUnique({ where: { idempotencyKey: input.idempotencyKey } });
      if (existing) return { orderNumber: existing.orderNumber, notificationId: null };
    }
    throw e;
  }
}

/** The only way an order status changes; always writes history. */
export async function changeOrderStatus(orderId: string, to: Status, changedBy: string) {
  return db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${orderId}))`;
    const order = await tx.order.findUnique({ where: { id: orderId } });
    if (!order) return null;
    if (order.status === to) return { order, changed: false };
    const updated = await tx.order.update({
      where: { id: orderId },
      data: { status: to, history: { create: { fromStatus: order.status, toStatus: to, changedBy } } },
    });
    return { order: updated, changed: true };
  });
}
