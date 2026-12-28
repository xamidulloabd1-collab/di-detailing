import Link from "next/link";
import { Table, Title } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { priceLabel } from "@/lib/format";

export default async function Services() {
  await requireAdmin();
  const services = await db.orm.public.Service.orderBy([(s) => s.sortOrder.asc(), (s) => s.createdAt.asc()]).all();
  return (
    <>
      <Title action={<Link href="/admin/services/new" className="btn btn-red btn-sm">Yangi xizmat</Link>}>Xizmatlar</Title>
      <Table head={["Nomi", "Narx", "Holat"]} empty={!services.length}>
        {services.map((s) => (
          <tr key={s.id}>
            <td><Link className="link" href={`/admin/services/${s.id}`}>{s.title}</Link></td>
            <td>{priceLabel(s)}</td><td>{s.isActive ? "Faol" : "Nofaol"}</td>
          </tr>
        ))}
      </Table>
    </>
  );
}
