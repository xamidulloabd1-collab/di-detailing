import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Gallery } from "@/components/portfolio/Gallery";
import { Placeholder } from "@/components/services/ServiceList";
import { getPortfolio, getServices } from "@/server/content";
import { priceLabel } from "@/lib/format";
import { uz } from "@/lib/i18n/uz";

type Props = { params: Promise<{ slug: string }> };
const find = async (slug: string) => (await getServices()).find((s) => s.slug === slug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = await find((await params).slug);
  if (!s) return {};
  return { title: `${s.title} G‘uzorda`, description: s.shortDescription, alternates: { canonical: `/services/${s.slug}` },
    openGraph: { title: s.title, description: s.shortDescription, ...(s.imageUrl && { images: [s.imageUrl] }) } };
}

export default async function ServicePage({ params }: Props) {
  const s = await find((await params).slug);
  if (!s) notFound();
  const related = await getPortfolio({ serviceId: s.id, take: 6 });
  return (
    <>
      <div className="wrap grid gap-10 pb-20 pt-28 md:pt-36 lg:grid-cols-[1fr_26rem] lg:gap-16">
        <div>
          <Link href="/services" className="link text-sm">{uz.service.all}</Link>
          <h1 className="h1 mt-6">{s.title}</h1>
          <p className="mt-2 text-silver" lang="en">{s.titleEn}</p>
          <p className="mt-6 max-w-2xl whitespace-pre-line text-lg">{s.description}</p>
          {(s.benefits ?? []).filter((b): b is string => b !== null).length > 0 && (
            <>
              <h2 className="h3 mt-10">{uz.service.benefits}</h2>
              <ul className="mt-4 max-w-2xl">
                {(s.benefits ?? []).filter((b): b is string => b !== null).map((b) => <li key={b} className="border-t border-line py-3">{b}</li>)}
              </ul>
            </>
          )}
          <div className="mt-8 flex flex-wrap items-center gap-6 bg-card p-6">
            <div><p className="text-sm text-silver">{uz.price.label}</p><p className="text-lg font-bold">{priceLabel(s)}</p></div>
            <Link href={`/booking?service=${s.slug}`} className="btn btn-red ml-auto">{uz.service.book}</Link>
          </div>
        </div>
        <div className="relative aspect-[4/5] w-full self-start overflow-hidden">
          {s.imageUrl ? <Image src={s.imageUrl} alt={s.title} fill priority sizes="(min-width:1024px) 26rem, 100vw" className="object-cover" /> : <Placeholder />}
        </div>
      </div>
      {related.items.length > 0 && (
        <div className="wrap pb-24">
          <h2 className="h2 mb-8">{uz.service.related}</h2>
          <Gallery items={related.items} />
        </div>
      )}
    </>
  );
}
