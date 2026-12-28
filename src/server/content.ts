import "server-only";
import { cache } from "react";
import { db } from "@/lib/db";
import type { Models } from "@/prisma/contract";

export type MediaType = Models.public_PortfolioItem["type"];

export const getServices = cache(() =>
  db.orm.public.Service
    .where({ isActive: true })
    .orderBy([(s) => s.sortOrder.asc(), (s) => s.createdAt.asc()])
    .all(),
);

export const PAGE_SIZE = 12;

export async function getPortfolio(o: { category?: string; type?: MediaType; serviceId?: string; featured?: boolean; page?: number; take?: number }) {
  const take = o.take ?? PAGE_SIZE;
  const page = o.page ?? 1;
  let categoryIds: string[] | undefined;
  if (o.category || o.serviceId) {
    const cats = await db.orm.public.PortfolioCategory
      .with((c) => o.category && c.where({ slug: o.category }))
      .with((c) => o.serviceId && c.where({ serviceId: o.serviceId }))
      .select("id")
      .all();
    categoryIds = cats.map((c) => c.id);
    if (!categoryIds.length) return { items: [], total: 0, pages: 1 };
  }
  const base = db.orm.public.PortfolioItem
    .where({ isPublished: true })
    .with((q) => o.type && q.where({ type: o.type }))
    .with((q) => o.featured === true && q.where({ isFeatured: true }))
    .with((q) => categoryIds && q.where((i) => categoryIds.length === 1 ? i.categoryId.eq(categoryIds[0]!) : i.categoryId.in(categoryIds)));  const [items, total] = await Promise.all([
    base
      .include("category", (c) => c.select("name"))
      .orderBy([(i) => i.sortOrder.asc(), (i) => i.createdAt.desc()])
      .offset((page - 1) * take)
      .limit(take)
      .all(),
    base.aggregate((a) => ({ total: a.count() })),
  ]);
  return { items, total: total.total, pages: Math.max(1, Math.ceil(total.total / take)) };
}
