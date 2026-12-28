import { notFound } from "next/navigation";
import { ActionForm } from "@/components/admin/ActionForm";
import { PortfolioForm } from "@/components/admin/PortfolioForm";
import { Title } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { deletePortfolio } from "@/server/admin/actions";

export default async function EditPortfolio({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const item = id === "new" ? undefined : await db.orm.public.PortfolioItem.first({ id });
  if (item === null) notFound();
  const categories = await db.orm.public.PortfolioCategory.orderBy((c) => c.sortOrder.asc()).select("id", "name").all();
  return (
    <>
      <Title>{item ? item.title : "Yangi ish"}</Title>
      <PortfolioForm key={item?.id ?? "new"} item={item} categories={categories} />
      {item && (
        <ActionForm action={deletePortfolio} submit="O‘chirish" submitClass="btn btn-line btn-sm" confirm="Ish portfoliodan o‘chirilsinmi?" className="mt-10">
          <input type="hidden" name="id" value={item.id} />
        </ActionForm>
      )}
    </>
  );
}
