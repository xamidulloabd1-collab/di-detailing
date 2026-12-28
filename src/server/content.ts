import "server-only";
import { cache } from "react";
import { db } from "@/lib/db";
import type { MediaType } from "@/generated/prisma/client";

export const getServices = cache(() =>
  db.service.findMany({ where: { isActive: true }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] }),
);

export const PAGE_SIZE = 12;

export async function getPortfolio(o: { category?: string; type?: MediaType; serviceId?: string; featured?: boolean; page?: number; take?: number }) {
  const where = {
    isPublished: true,
    ...(o.type && { type: o.type }),
    ...(o.featured && { isFeatured: true }),
    ...((o.category || o.serviceId) && { category: { ...(o.category && { slug: o.category }), ...(o.serviceId && { serviceId: o.serviceId }) } }),
  };
  const take = o.take ?? PAGE_SIZE;
  const [items, total] = await Promise.all([
    db.portfolioItem.findMany({
      where, take, skip: ((o.page ?? 1) - 1) * take,
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      include: { category: { select: { name: true } } },
    }),
    db.portfolioItem.count({ where }),
  ]);
  return { items, total, pages: Math.max(1, Math.ceil(total / take)) };
}
