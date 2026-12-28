import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/ui/PageHead";
import { Gallery } from "@/components/portfolio/Gallery";
import { getPortfolio } from "@/server/content";
import { db } from "@/lib/db";
import { uz } from "@/lib/i18n/uz";

export const metadata: Metadata = {
  title: "Portfolio: surat va videolar",
  description: "DI Detailing G‘uzor studiyasida bajarilgan ishlar: surat, video va oldin-keyin taqqoslashlari.",
  alternates: { canonical: "/portfolio" },
};

const TYPES = ["IMAGE", "VIDEO", "BEFORE_AFTER"] as const;

export default async function PortfolioPage({ searchParams }: { searchParams: Promise<{ category?: string; type?: string; page?: string }> }) {
  const q = await searchParams;
  const type = TYPES.find((t) => t === q.type);
  const page = Math.max(1, Math.min(1000, Math.floor(Number(q.page)) || 1));
  const category = typeof q.category === "string" ? q.category : undefined;
  const [categories, result] = await Promise.all([
    db.orm.public.PortfolioCategory.orderBy([(c) => c.sortOrder.asc(), (c) => c.name.asc()]).all(),
    getPortfolio({ category, type, page }),
  ]);
  const href = (p: { category?: string; type?: string; page?: number }) => {
    const sp = new URLSearchParams();
    if (p.category) sp.set("category", p.category);
    if (p.type) sp.set("type", p.type);
    if (p.page && p.page > 1) sp.set("page", String(p.page));
    return `/portfolio${sp.size ? `?${sp}` : ""}`;
  };
  const chip = "shrink-0 rounded-sm border border-line px-4 py-2 text-sm font-semibold aria-[current=true]:border-white aria-[current=true]:bg-white aria-[current=true]:text-black";
  return (
    <>
      <PageHead title={uz.portfolio.title} intro={uz.portfolio.intro} />
      <div className="wrap pb-24">
        <nav aria-label="Xizmat bo‘yicha saralash" className="flex gap-2 overflow-x-auto pb-3">
          <Link href={href({ type })} className={chip} aria-current={!category}>{uz.portfolio.all}</Link>
          {categories.map((c) => <Link key={c.id} href={href({ category: c.slug, type })} className={chip} aria-current={category === c.slug}>{c.name}</Link>)}
        </nav>
        <nav aria-label="Turi bo‘yicha saralash" className="mb-8 flex gap-5 overflow-x-auto border-b border-line text-sm font-semibold">
          {[undefined, ...TYPES].map((t) => (
            <Link key={t ?? "all"} href={href({ category, type: t })} aria-current={type === t}
              className="shrink-0 py-3 text-silver aria-[current=true]:text-white aria-[current=true]:shadow-[inset_0_-2px_0_var(--color-red)]">
              {t ? uz.portfolio.types[t] : uz.portfolio.all}
            </Link>
          ))}
        </nav>
        {result.items.length ? <Gallery key={`${category}-${type}-${page}`} items={result.items} /> : <p className="lead py-10">{uz.portfolio.empty}</p>}
        {result.pages > 1 && (
          <nav aria-label={uz.portfolio.page} className="mt-10 flex items-center justify-center gap-4">
            {page > 1 && <Link className="btn btn-line btn-sm" href={href({ category, type, page: page - 1 })}>{uz.portfolio.prev}</Link>}
            <span className="text-sm text-silver">{page} / {result.pages}</span>
            {page < result.pages && <Link className="btn btn-line btn-sm" href={href({ category, type, page: page + 1 })}>{uz.portfolio.next}</Link>}
          </nav>
        )}
      </div>
    </>
  );
}
