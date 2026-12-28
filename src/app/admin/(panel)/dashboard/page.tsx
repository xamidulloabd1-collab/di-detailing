import Link from "next/link";
import { and } from "@prisma/orm-postgres/orm-client";
import { Badge, Table, Title } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate, formatSum } from "@/lib/format";
import { ORDER_STATUSES, STATUS_LABEL } from "@/lib/status";
import { telegramConfig } from "@/lib/config";
import { telegramConfigured } from "@/lib/telegram";

export default async function Dashboard() {
  await requireAdmin();
  const [groups, customers, revenue, noAmount, months, recent, unsent] = await Promise.all([
    db.orm.public.Order.groupBy("status").aggregate((a) => ({ count: a.count() })),
    db.orm.public.Customer.aggregate((a) => ({ total: a.count() })),
    db.orm.public.Order.where({ status: "COMPLETED" }).aggregate((a) => ({ amount: a.sum("amount") })),
    db.orm.public.Order.where((o) => and(o.status.eq("COMPLETED"), o.amount.isNull())).aggregate((a) => ({ total: a.count() })),
    db.query(db.raw.sql`
      SELECT to_char(("createdAt" AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Tashkent', 'YYYY-MM') AS month,
             COALESCE(SUM("amount"), 0)::bigint AS total, COUNT(*)::bigint AS orders
      FROM "Order" WHERE "status" = 'COMPLETED' GROUP BY 1 ORDER BY 1 DESC LIMIT 6`
      .returnsRow({
        month: { codecId: "pg/text@1" },
        total: { codecId: "pg/int8@1" },
        orders: { codecId: "pg/int8@1" },
      }).build()),
    db.orm.public.Order.include("service", (s) => s.select("title")).orderBy((o) => o.createdAt.desc()).limit(8).all(),
    db.orm.public.NotificationLog.where((n) => n.status.neq("SENT")).aggregate((a) => ({ total: a.count() })),
  ]);
  const cfg = telegramConfig();
  const count = Object.fromEntries(groups.map((g) => [g.status, g.count]));
  const total = groups.reduce((n, g) => n + g.count, 0);
  const cards: [string, string | number, string][] = [
    ["Jami buyurtmalar", total, "/admin/orders"],
    ...ORDER_STATUSES.map((s): [string, number, string] => [STATUS_LABEL[s], count[s] ?? 0, `/admin/orders?status=${s}`]),
    ["Mijozlar", customers.total, "/admin/customers"],
  ];
  return (
    <>
      <Title>Umumiy ko‘rsatkichlar</Title>
      {(unsent.total > 0 || !telegramConfigured(cfg)) && (
        <p className="mb-6 border border-red bg-red/10 p-4 text-sm">
          {!telegramConfigured(cfg) && "Telegram hali sozlanmagan: TELEGRAM_BOT_TOKEN qiymatini kiriting. "}
          {unsent.total > 0 && `${unsent.total} ta xabarnoma Telegramga yetib bormagan. Buyurtmalar saqlangan.`}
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
      <p className="text-3xl font-extrabold">{formatSum(revenue.amount ?? 0)}</p>
      <p className="mb-4 mt-1 text-sm text-silver">
        Yakunlangan buyurtmalarga kiritilgan summalar.{noAmount.total > 0 && ` ${noAmount.total} ta yakunlangan buyurtmada summa kiritilmagan.`}
      </p>
      <Table head={["Buyurtma oyi", "Yakunlangan", "Summa"]} empty={!months.length}>
        {months.map((m) => <tr key={m.month}><td>{m.month}</td><td>{Number(m.orders)}</td><td>{formatSum(Number(m.total))}</td></tr>)}
      </Table>
      <h2 className="mb-3 mt-10 text-xl">So‘nggi buyurtmalar</h2>
      <Table head={["#", "Sana", "Mijoz", "Xizmat", "Holat"]} empty={!recent.length}>
        {recent.map((o) => (
          <tr key={o.id}>
            <td><Link className="link" href={`/admin/orders/${o.id}`}>#{o.orderNumber}</Link></td>
            <td className="whitespace-nowrap">{formatDate(o.createdAt)}</td><td>{o.customerName}</td><td>{o.service?.title}</td><td><Badge status={o.status} /></td>
          </tr>
        ))}
      </Table>
    </>
  );
}
