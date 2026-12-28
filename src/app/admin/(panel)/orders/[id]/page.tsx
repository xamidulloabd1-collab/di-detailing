import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/admin/ActionForm";
import { Area, Badge, Field, Title } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { formatPhone } from "@/lib/phone";
import { ORDER_STATUSES, STATUS_LABEL } from "@/lib/status";
import { resendNotification, saveOrder, setOrderStatus } from "@/server/admin/actions";

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const order = await db.orm.public.Order
    .include("service")
    .include("customer", (c) => c.include("orders", (o) => o.count()))
    .include("history", (h) => h.orderBy((x) => x.createdAt.asc()))
    .include("notifications", (n) => n.orderBy((x) => x.createdAt.asc()))
    .first({ id: (await params).id });
  if (!order) notFound();
  return (
    <>
      <Title action={<Badge status={order.status} />}>Buyurtma #{order.orderNumber}</Title>
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="space-y-8">
          <dl className="space-y-3 bg-card p-5">
            <div><dt className="text-sm text-silver">Mijoz</dt><dd><Link className="link" href={`/admin/customers/${order.customerId}`}>{order.customerName}</Link> ({order.customer?.orders ?? 0} ta buyurtma)</dd></div>
            <div><dt className="text-sm text-silver">Telefon</dt><dd><a className="text-xl font-bold" href={`tel:${order.customerPhone}`}>{formatPhone(order.customerPhone)}</a></dd></div>
            <div><dt className="text-sm text-silver">Xizmat</dt><dd>{order.service?.title}</dd></div>
            <div><dt className="text-sm text-silver">Izoh</dt><dd className="whitespace-pre-line break-words">{order.message ?? "—"}</dd></div>
            <div><dt className="text-sm text-silver">Yuborilgan vaqt</dt><dd>{formatDate(order.createdAt)}</dd></div>
          </dl>
          <ActionForm action={setOrderStatus} submit="Holatni yangilash" className="space-y-3">
            <input type="hidden" name="id" value={order.id} />
            <label className="field"><span>Holat</span>
              <select className="input" name="status" defaultValue={order.status} key={order.status}>
                {ORDER_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
              </select>
            </label>
          </ActionForm>
          <ActionForm action={saveOrder} submit="Saqlash" className="space-y-3">
            <input type="hidden" name="id" value={order.id} />
            <Field label="Yakuniy summa, so‘m" name="amount" value={order.amount} inputMode="numeric" />
            <Area label="Ichki eslatmalar (mijozga ko‘rinmaydi)" name="internalNotes" value={order.internalNotes} maxLength={3000} />
          </ActionForm>
        </div>
        <div className="space-y-8">
          <section>
            <h2 className="mb-3 text-xl">Holatlar tarixi</h2>
            <ol className="border-l border-line pl-4">
              {order.history.map((h) => (
                <li key={h.id} className="pb-4">
                  <Badge status={h.toStatus} />
                  <p className="mt-1 text-sm text-silver">{formatDate(h.createdAt)} — {h.changedBy}</p>
                </li>
              ))}
            </ol>
          </section>
          <section>
            <h2 className="mb-3 text-xl">Telegram xabarnomasi</h2>
            {order.notifications.map((n) => (
              <div key={n.id} className="space-y-3 bg-card p-4 text-sm">
                <p><strong>{n.status === "SENT" ? "Yuborilgan" : n.status === "FAILED" ? "Yuborilmadi" : "Navbatda"}</strong>
                  {n.sentAt ? ` — ${formatDate(n.sentAt)}` : ` — urinishlar: ${n.attempts}`}</p>
                {n.lastError && <p className="break-words text-silver">{n.lastError}</p>}
                {n.status !== "SENT" && (
                  <ActionForm action={resendNotification} submit="Qayta yuborish" submitClass="btn btn-line btn-sm">
                    <input type="hidden" name="id" value={n.id} />
                  </ActionForm>
                )}
              </div>
            ))}
          </section>
        </div>
      </div>
    </>
  );
}
