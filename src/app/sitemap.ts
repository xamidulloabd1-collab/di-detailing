import type { MetadataRoute } from "next";
import { getServices } from "@/server/content";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = ["", "/services", "/portfolio", "/about", "/contact", "/booking", "/privacy"];
  return [
    ...pages.map((p) => ({ url: `${siteUrl()}${p}` })),
    ...(await getServices()).map((s) => ({ url: `${siteUrl()}/services/${s.slug}`, lastModified: s.updatedAt })),
  ];
}
