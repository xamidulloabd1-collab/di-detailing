import Link from "next/link";
import { and, or } from "@prisma/orm-postgres/orm-client";
import { Badge, Pager, Table, Title } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { formatPhone } from "@/lib/phone";
import { isStatus, ORDER_STATUSES, STATUS_LABEL } from "@/lib/status";

const SIZE = 25;
type Query = { q?: string; from?: string; to?: string; service?: string; status?: string; page?: string };

// Dates in the filter are Tashkent calendar days.
const day = (v: string, end = false) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return undefined;
  const d = new Date(`${v}T${end ? "23:59:59.999" : "00:00:00"}+05:00`);
  return Number.isNaN(d.getTime()) ? undefined : d;
};

export default async function Orders({ searchParams }: { searchParams: Promise<Query> }) {
  await requireAdmin();
  const raw = await searchParams;
  const base = Object.fromEntries((["q", "from", "to", "service", "status"] as const)
    .flatMap((k) => (typeof raw[k] === "string" && raw[k] ? [[k, raw[k]!.slice(0, 80)]] : [])));
  const page = Math.max(1, Math.min(100000, Math.floor(Number(raw.page)) || 1));
  const { q, from, to, service, status } = base;

  const col = db.orm.public.Order
    .with((c) => isStatus(status) && c.where({ status }))
    .with((c) => service && c.where({ serviceId: service }))
    .with((c) => {
      const fromD = from ? day(from) : undefined;
      const toD = to ? day(to, true) : undefined;
      if (!fromD && !toD) return false;
      return c.where((o) => and(
        ...(fromD ? [o.createdAt.gte(fromD)] : []),
        ...(toD ? [o.createdAt.lte(toD)] : []),
      ));
    })
    .with((c) => {
      if (!q) return false;
      const term = q.trim();
      const digits = term.replace(/\D/g, "");
      const number = /^#?\d{1,9}$/.test(term) ? Number(digits) : null;
      return c.where((o) => or(
        o.customerName.ilike(`%${term}%`),
        ...(digits.length >= 3 ? [o.customerPhone.like(`%${digits}%`)] : []),
        ...(number !== null ? [o.orderNumber.eq(number)] : []),
      ));
    });

  const [orders, total, services] = await Promise.all([
    col.include("service", (s) => s.select("title"))
      .orderBy((o) => o.createdAt.desc())
      .offset((page - 1) * SIZE)
      .limit(SIZE)
      .all(),
    col.aggregate((a) => ({ total: a.count() })),
    db.orm.public.Service.orderBy((s) => s.sortOrder.asc()).select("id", "title").all(),
  ]);
  const totalCount = total.total;
  return (
    <>
      <Title>Buyurtmalar ({totalCount})</Title>
      <form className="mb-5 grid gap-3 md:grid-cols-3 xl:grid-cols-[1.5fr_1fr_1fr_1.3fr_1fr_auto]">
        <input className="input" name="q" defaultValue={q} placeholder="Ism, telefon yoki #raqam" aria-label="Qidirish" />
        <input className="input" type="date" name="from" defaultValue={from} aria-label="Sanadan" />
        <input className="input" type="date" name="to" defaultValue={to} aria-label="Sanagacha" />
        <select className="input" name="service" defaultValue={service ?? ""} aria-label="Xizmat">
          <option value="">Barcha xizmatlar</option>
          {services.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
        </select>
        <select className="input" name="status" defaultValue={status ?? ""} aria-label="Holat">
          <option value="">Barcha holatlar</option>
          {ORDER_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </select>
        <div className="flex gap-2"><button className="btn btn-red">Saralash</button><Link className="btn btn-line" href="/admin/orders">Tozalash</Link></div>
      </form>
      <Table head={["#", "Sana", "Mijoz", "Telefon", "Xizmat", "Holat"]} empty={!orders.length}>
        {orders.map((o) => (
          <tr key={o.id}>
            <td><Link className="link" href={`/admin/orders/${o.id}`}>#{o.orderNumber}</Link></td>
            <td className="whitespace-nowrap">{formatDate(o.createdAt)}</td><td>{o.customerName}</td>
            <td className="whitespace-nowrap"><a href={`tel:${o.customerPhone}`}>{formatPhone(o.customerPhone)}</a></td>
            <td>{o.service?.title}</td><td><Badge status={o.status} /></td>
          </tr>
        ))}
      </Table>
      <Pager page={page} pages={Math.ceil(totalCount / SIZE)} base={base} />
    </>
  );
}
