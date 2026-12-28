import Link from "next/link";
import { Pager, Table, Title } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { formatPhone } from "@/lib/phone";
import type { Prisma } from "@/generated/prisma/client";

const SIZE = 25;

export default async function Customers({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  await requireAdmin();
  const raw = await searchParams;
  const q = typeof raw.q === "string" ? raw.q.trim().slice(0, 80) : "";
  const page = Math.max(1, Math.min(100000, Math.floor(Number(raw.page)) || 1));
  const digits = q.replace(/\D/g, "");
  const where: Prisma.CustomerWhereInput = q
    ? { OR: [{ name: { contains: q, mode: "insensitive" } }, ...(digits.length >= 3 ? [{ phone: { contains: digits } }] : [])] }
    : {};
  const [customers, total] = await Promise.all([
    db.customer.findMany({
      where, orderBy: { createdAt: "desc" }, skip: (page - 1) * SIZE, take: SIZE,
      include: { _count: { select: { orders: true } }, orders: { orderBy: { createdAt: "desc" }, take: 1, select: { createdAt: true } } },
    }),
    db.customer.count({ where }),
  ]);
  return (
    <>
      <Title>Mijozlar ({total})</Title>
      <form className="mb-5 flex max-w-lg gap-3">
        <input className="input" name="q" defaultValue={q} placeholder="Ism yoki telefon" aria-label="Mijoz qidirish" />
        <button className="btn btn-red">Qidirish</button>
      </form>
      <Table head={["Ism", "Telefon", "Buyurtmalar", "So‘nggi buyurtma"]} empty={!customers.length}>
        {customers.map((c) => (
          <tr key={c.id}>
            <td><Link className="link" href={`/admin/customers/${c.id}`}>{c.name}</Link></td>
            <td className="whitespace-nowrap"><a href={`tel:${c.phone}`}>{formatPhone(c.phone)}</a></td>
            <td>{c._count.orders}</td><td>{c.orders[0] ? formatDate(c.orders[0].createdAt) : "—"}</td>
          </tr>
        ))}
      </Table>
      <Pager page={page} pages={Math.ceil(total / SIZE)} base={q ? { q } : {}} />
    </>
  );
}
