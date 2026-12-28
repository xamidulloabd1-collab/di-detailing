import Link from "next/link";
import { ActionForm } from "@/components/admin/ActionForm";
import { Field, Pager, Table, Title } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { addCategory, deleteCategory } from "@/server/admin/actions";

const SIZE = 25;
const TYPE = { IMAGE: "Surat", VIDEO: "Video", BEFORE_AFTER: "Oldin / keyin" };

export default async function Portfolio({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireAdmin();
  const page = Math.max(1, Math.min(100000, Math.floor(Number((await searchParams).page)) || 1));
  const [items, total, categories, services] = await Promise.all([
    db.orm.public.PortfolioItem.include("category").orderBy([(i) => i.sortOrder.asc(), (i) => i.createdAt.desc()]).offset((page - 1) * SIZE).limit(SIZE).all(),
    db.orm.public.PortfolioItem.aggregate((a) => ({ total: a.count() })),
    db.orm.public.PortfolioCategory.include("items", (i) => i.count()).orderBy([(c) => c.sortOrder.asc(), (c) => c.name.asc()]).all(),
    db.orm.public.Service.orderBy((s) => s.sortOrder.asc()).select("id", "title").all(),
  ]);
  const totalCount = total.total;
  return (
    <>
      <Title action={<Link href="/admin/portfolio/new" className="btn btn-red btn-sm">Yangi ish</Link>}>Portfolio ({totalCount})</Title>
      <Table head={["Sarlavha", "Turi", "Kategoriya", "Bosh sahifa", "Holat"]} empty={!items.length}>
        {items.map((i) => (
          <tr key={i.id}>
            <td><Link className="link" href={`/admin/portfolio/${i.id}`}>{i.title}</Link></td>
            <td>{TYPE[i.type]}</td><td>{i.category?.name ?? "—"}</td><td>{i.isFeatured ? "Ha" : "—"}</td><td>{i.isPublished ? "E’lon qilingan" : "Yashirin"}</td>
          </tr>
        ))}
      </Table>
      <Pager page={page} pages={Math.ceil(totalCount / SIZE)} base={{}} />
      <h2 className="mb-3 mt-10 text-xl">Kategoriyalar</h2>
      <ul className="max-w-2xl border-t border-line">
        {categories.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-line py-2">
            <span>{c.name} <span className="text-silver">({c.items})</span></span>
            <ActionForm action={deleteCategory} submit="O‘chirish" submitClass="btn btn-line btn-sm" confirm="Kategoriya o‘chirilsinmi? Ishlar saqlanib qoladi.">
              <input type="hidden" name="id" value={c.id} />
            </ActionForm>
          </li>
        ))}
      </ul>
      <ActionForm action={addCategory} submit="Kategoriya qo‘shish" className="mt-5 max-w-md space-y-3">
        <Field label="Yangi kategoriya" name="name" required />
        <label className="field"><span>Bog‘langan xizmat</span>
          <select className="input" name="serviceId"><option value="">Yo‘q</option>{services.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</select>
        </label>
      </ActionForm>
    </>
  );
}
