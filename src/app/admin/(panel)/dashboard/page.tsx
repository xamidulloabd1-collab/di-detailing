import Link from "next/link";
import { Badge, Table, Title } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate, formatSum } from "@/lib/format";
import { ORDER_STATUSES, STATUS_LABEL } from "@/lib/status";
import { telegramConfigured } from "@/lib/telegram";

export default async function Dashboard() {
  await requireAdmin();
  const [groups, customers, revenue, noAmount, months, recent, unsent] = await Promise.all([
    db.order.groupBy({ by: ["status"], _count: true }),
    db.customer.count(),
    db.order.aggregate({ where: { status: "COMPLETED" }, _sum: { amount: true } }),
    db.order.count({ where: { status: "COMPLETED", amount: null } }),
    db.$queryRaw<{ month: string; total: bigint; orders: bigint }[]>`
      SELECT to_char(("createdAt" AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Tashkent', 'YYYY-MM') AS month,
             COALESCE(SUM("amount"), 0)::bigint AS total, COUNT(*)::bigint AS orders
      FROM "Order" WHERE "status" = 'COMPLETED' GROUP BY 1 ORDER BY 1 DESC LIMIT 6`,
    db.order.findMany({ orderBy: { createdAt: "desc" }, take: 8, include: { service: { select: { title: true } } } }),
    db.notificationLog.count({ where: { status: { not: "SENT" } } }),
  ]);
  const count = Object.fromEntries(groups.map((g) => [g.status, g._count]));
  const total = groups.reduce((n, g) => n + g._count, 0);
  const cards: [string, string | number, string][] = [
    ["Jami buyurtmalar", total, "/admin/orders"],
    ...ORDER_STATUSES.map((s): [string, number, string] => [STATUS_LABEL[s], count[s] ?? 0, `/admin/orders?status=${s}`]),
    ["Mijozlar", customers, "/admin/customers"],
  ];
  return (
    <>
      <Title>Umumiy ko‘rsatkichlar</Title>
      {(unsent > 0 || !telegramConfigured()) && (
        <p className="mb-6 border border-red bg-red/10 p-4 text-sm">
          {!telegramConfigured() && "Telegram hali sozlanmagan: TELEGRAM_BOT_TOKEN qiymatini kiriting. "}
          {unsent > 0 && `${unsent} ta xabarnoma Telegramga yetib bormagan. Buyurtmalar saqlangan.`}
        </p>
      )}
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {cards.map(([label, value, href]) => (
          <li key={label}>
            <Link href={href} className="block bg-card p-4 hover:bg-[#222]">
              <span className="block text-sm text-silver">{label}</span>
              <span className="mt-1 block text-3xl font-extrabold">{value}</span>
            </Link>
          </li>
        ))}
      </ul>
      <h2 className="mb-3 mt-10 text-xl">Tushum</h2>
      <p className="text-3xl font-extrabold">{formatSum(revenue._sum.amount ?? 0)}</p>
      <p className="mb-4 mt-1 text-sm text-silver">
        Yakunlangan buyurtmalarga kiritilgan summalar.{noAmount > 0 && ` ${noAmount} ta yakunlangan buyurtmada summa kiritilmagan.`}
      </p>
      <Table head={["Buyurtma oyi", "Yakunlangan", "Summa"]} empty={!months.length}>
        {months.map((m) => <tr key={m.month}><td>{m.month}</td><td>{Number(m.orders)}</td><td>{formatSum(Number(m.total))}</td></tr>)}
      </Table>
      <h2 className="mb-3 mt-10 text-xl">So‘nggi buyurtmalar</h2>
      <Table head={["#", "Sana", "Mijoz", "Xizmat", "Holat"]} empty={!recent.length}>
        {recent.map((o) => (
          <tr key={o.id}>
            <td><Link className="link" href={`/admin/orders/${o.id}`}>#{o.orderNumber}</Link></td>
            <td className="whitespace-nowrap">{formatDate(o.createdAt)}</td><td>{o.customerName}</td><td>{o.service.title}</td><td><Badge status={o.status} /></td>
          </tr>
        ))}
      </Table>
    </>
  );
}
