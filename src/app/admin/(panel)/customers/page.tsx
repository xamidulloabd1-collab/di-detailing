import Link from "next/link";
import { or } from "@prisma/orm-postgres/orm-client";
import { Pager, Table, Title } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { formatPhone } from "@/lib/phone";
import type { Models } from "@/prisma/contract";

type Customer = Models.public_Customer;

const SIZE = 25;

export default async function Customers({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  await requireAdmin();
  const raw = await searchParams;
  const q = typeof raw.q === "string" ? raw.q.trim().slice(0, 80) : "";
  const page = Math.max(1, Math.min(100000, Math.floor(Number(raw.page)) || 1));
  const digits = q.replace(/\D/g, "");
  const where = q
    ? { OR: [{ name: { contains: q, mode: "insensitive" } }, ...(digits.length >= 3 ? [{ phone: { contains: digits } }] : [])] }
    : {};
  const [customers, total] = await Promise.all([
    db.orm.public.Customer
      .with((c) => {
        if (!q) return false;
        return c.where((cu) => or(
          cu.name.ilike(`%${q}%`),
          ...(digits.length >= 3 ? [cu.phone.like(`%${digits}%`)] : []),
        ));
      })
      .include("orders", (o) => o.combine({ total: o.count(), latest: o.orderBy((x) => x.createdAt.desc()).limit(1).select("createdAt") }))
      .orderBy((c) => c.createdAt.desc())
      .offset((page - 1) * SIZE)
      .limit(SIZE)
      .all(),
    db.orm.public.Customer
      .with((c) => {
        if (!q) return false;
        return c.where((cu) => or(
          cu.name.ilike(`%${q}%`),
          ...(digits.length >= 3 ? [cu.phone.like(`%${digits}%`)] : []),
        ));
      })
      .aggregate((a) => ({ total: a.count() })),
  ]);
  const totalCount = total.total;
  return (
    <>
      <Title>Mijozlar ({totalCount})</Title>
      <form className="mb-5 flex max-w-lg gap-3">
        <input className="input" name="q" defaultValue={q} placeholder="Ism yoki telefon" aria-label="Mijoz qidirish" />
        <button className="btn btn-red">Qidirish</button>
      </form>
      <Table head={["Ism", "Telefon", "Buyurtmalar", "So‘nggi buyurtma"]} empty={!customers.length}>
        {customers.map((c) => (
          <tr key={c.id}>
            <td><Link className="link" href={`/admin/customers/${c.id}`}>{c.name}</Link></td>
            <td className="whitespace-nowrap"><a href={`tel:${c.phone}`}>{formatPhone(c.phone)}</a></td>
            <td>{c.orders.total}</td><td>{c.orders.latest[0] ? formatDate(c.orders.latest[0].createdAt) : "—"}</td>
          </tr>
        ))}
      </Table>
      <Pager page={page} pages={Math.ceil(totalCount / SIZE)} base={q ? { q } : {}} />
    </>
  );
}
