import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Table, Title } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate, formatSum } from "@/lib/format";
import { formatPhone } from "@/lib/phone";

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const c = await db.customer.findUnique({
    where: { id: (await params).id },
    include: { orders: { orderBy: { createdAt: "desc" }, include: { service: { select: { title: true } } } } },
  });
  if (!c) notFound();
  return (
    <>
      <Title>{c.name}</Title>
      <p className="mb-6"><a className="text-xl font-bold" href={`tel:${c.phone}`}>{formatPhone(c.phone)}</a><span className="ml-4 text-silver">Jami buyurtmalar: {c.orders.length}</span></p>
      <Table head={["#", "Sana", "Xizmat", "Summa", "Holat"]} empty={!c.orders.length}>
        {c.orders.map((o) => (
          <tr key={o.id}>
            <td><Link className="link" href={`/admin/orders/${o.id}`}>#{o.orderNumber}</Link></td>
            <td className="whitespace-nowrap">{formatDate(o.createdAt)}</td><td>{o.service.title}</td>
            <td>{o.amount === null ? "—" : formatSum(o.amount)}</td><td><Badge status={o.status} /></td>
          </tr>
        ))}
      </Table>
    </>
  );
}
