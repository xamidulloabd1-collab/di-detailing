import { and, or } from "@prisma/orm-postgres/orm-client";
import { db, isUniqueViolation } from "@/lib/db";
import { normalizeUzPhone } from "@/lib/phone";
import type { BookingInput } from "@/lib/validation/booking";
import type { Status } from "@/lib/status";

const DUPLICATE_WINDOW_MS = 5 * 60_000;

export class UnknownServiceError extends Error {}

/** Persists the order and its notification atomically, before anything is sent. */
export async function createOrder(input: BookingInput) {
  const phone = normalizeUzPhone(input.customerPhone)!;
  const service = await db.orm.public.Service.where({ id: input.serviceId }).first();
  if (!service || !service.isActive) throw new UnknownServiceError();

  try {
    return await db.transaction(async (tx) => {
      // Serialise submissions from one phone so two parallel clicks cannot both insert.
      await tx.execute(tx.raw.sql`SELECT pg_advisory_xact_lock(hashtext(${phone}))`.affectedCount().build());
      const existing = await tx.orm.public.Order
        .where((o) => or(
          o.idempotencyKey.eq(input.idempotencyKey),
          and(
            o.customerPhone.eq(phone),
            o.serviceId.eq(service.id),
            o.status.eq("NEW"),
            o.createdAt.gte(new Date(Date.now() - DUPLICATE_WINDOW_MS)),
          ),
        ))
        .first();
      if (existing) return { orderNumber: existing.orderNumber, notificationId: null };

      // The first name given for a number is kept; each order keeps its own snapshot.
      const customer = await tx.orm.public.Customer.upsert({
        create: { phone, name: input.customerName },
        update: {},
        conflictOn: ["phone"],
      });
      const order = await tx.orm.public.Order.create({
        idempotencyKey: input.idempotencyKey, customerName: input.customerName, customerPhone: phone,
        customerId: customer.id, serviceId: service.id, message: input.message || null,
      });
      const notification = await tx.orm.public.NotificationLog.create({ orderId: order.id });
      return { orderNumber: order.orderNumber, notificationId: notification.id };
    });
  } catch (e) {
    if (isUniqueViolation(e)) {
      const existing = await db.orm.public.Order.where({ idempotencyKey: input.idempotencyKey }).first();
      if (existing) return { orderNumber: existing.orderNumber, notificationId: null };
    }
    throw e;
  }
}

/** The only way an order status changes; always writes history. */
export async function changeOrderStatus(orderId: string, to: Status, changedBy: string) {
  return db.transaction(async (tx) => {
    await tx.execute(tx.raw.sql`SELECT pg_advisory_xact_lock(hashtext(${orderId}))`.affectedCount().build());
    const order = await tx.orm.public.Order.first({ id: orderId });
    if (!order) return null;
    if (order.status === to) return { order, changed: false };
    const updated = await tx.orm.public.Order.where({ id: orderId }).updateFirst({ status: to });
    if (!updated) return null;
    await tx.orm.public.OrderStatusHistory.create({ orderId, fromStatus: order.status, toStatus: to, changedBy });
    return { order: updated, changed: true };
  });
}
