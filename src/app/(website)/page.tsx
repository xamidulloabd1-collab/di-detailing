import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { Hero } from "@/components/homepage/Hero";
import { ServiceList } from "@/components/services/ServiceList";
import { BeforeAfter } from "@/components/portfolio/BeforeAfter";
import { Gallery } from "@/components/portfolio/Gallery";
import { ContactDetails } from "@/components/layout/ContactDetails";
import { JsonLd } from "@/components/ui/JsonLd";
import { getPortfolio, getServices } from "@/server/content";
import { getSettings } from "@/server/settings";
import { db } from "@/lib/db";
import { uz } from "@/lib/i18n/uz";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function HomePage() {
  const [s, services, featured, comparisons, reviews] = await Promise.all([
    getSettings(), getServices(),
    getPortfolio({ featured: true, take: 6 }),
    getPortfolio({ type: "BEFORE_AFTER", take: 1 }),
    db.orm.public.Review.where({ isApproved: true }).orderBy((r) => r.createdAt.desc()).limit(6).all(),
  ]);
  const ba = comparisons.items[0];
  return (
    <>
      <JsonLd settings={s} />
      <Hero brand={s.businessName} video={s.heroVideoUrl} image={s.heroImageUrl} />

      <section className="section bg-dark">
        <div className="wrap grid items-center gap-10 lg:grid-cols-2 lg:gap-20">
          <div>
            <h2 className="h2">{uz.home.aboutTitle}</h2>
            <p className="lead mt-5">{uz.about.body[0]}</p>
            <p className="mt-4 font-semibold">{uz.hours}</p>
            <Link href="/about" className="link mt-6 inline-block">{uz.home.aboutMore}</Link>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden">
            <Image src="/images/exterior.jpg" alt="DI Detailing studiyasida tayyor avtomobil" fill sizes="(min-width:1024px) 38rem, 100vw" className="object-cover" />
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2 className="h2 mb-10">{uz.home.servicesTitle}</h2>
          <ServiceList services={services} />
        </div>
      </section>

      {ba?.beforeUrl && ba.afterUrl && (
        <section className="section bg-dark">
          <div className="wrap grid items-center gap-10 lg:grid-cols-[1fr_30rem]">
            <div>
              <h2 className="h2">{uz.home.baTitle}</h2>
              <p className="lead mt-5">{uz.home.baText}</p>
              <p className="mt-6 font-bold">{ba.title}</p>
              <Link href="/portfolio?type=BEFORE_AFTER" className="link mt-4 inline-block">{uz.home.portfolioAll}</Link>
            </div>
            <BeforeAfter before={ba.beforeUrl} after={ba.afterUrl} title={ba.title} />
          </div>
        </section>
      )}

      {featured.items.length > 0 && (
        <section className="section">
          <div className="wrap">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
              <h2 className="h2">{uz.home.portfolioTitle}</h2>
              <Link href="/portfolio" className="link">{uz.home.portfolioAll}</Link>
            </div>
            <Gallery items={featured.items} />
          </div>
        </section>
      )}

      <section className="section bg-dark">
        <div className="wrap">
          <h2 className="h2">{uz.home.whyTitle}</h2>
          <ul className="mt-10 grid gap-x-12 md:grid-cols-2">
            {uz.home.why.map((w) => (
              <li key={w.t} className="border-t border-line py-7">
                <h3 className="h3">{w.t}</h3>
                <p className="mt-2 text-silver">{w.d}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2 className="h2 mb-8">{uz.home.reviewsTitle}</h2>
          {reviews.length === 0 ? (
            <p className="lead">{uz.home.reviewsEmpty}</p>
          ) : (
            <ul className="grid gap-4 md:grid-cols-3">
              {reviews.map((r) => (
                <li key={r.id} className="bg-card p-6">
                  {r.rating && <p className="text-red-text" aria-label={`${r.rating}/5`}>{"★".repeat(r.rating)}</p>}
                  <blockquote className="mt-2 whitespace-pre-line">{r.body}</blockquote>
                  <p className="mt-4 font-bold">{r.authorName}</p>
                  {r.source && <p className="text-sm text-silver">{r.source}</p>}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="border-y border-line py-14">
        <div className="wrap flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div>
            <h2 className="h3">{uz.home.instaTitle}</h2>
            <p className="mt-2 text-silver">{uz.home.instaText}</p>
          </div>
          <a href={s.instagramUrl} target="_blank" rel="noopener noreferrer" className="btn btn-line">{uz.home.instaCta}</a>
        </div>
      </section>

      <section className="section">
        <div className="wrap grid gap-12 lg:grid-cols-2">
          <div>
            <h2 className="h2">{uz.home.contactTitle}</h2>
            <Link href="/booking" className="btn btn-red mt-8">{uz.nav.book}</Link>
          </div>
          <ContactDetails settings={s} />
        </div>
      </section>
    </>
  );
}
