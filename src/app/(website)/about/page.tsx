import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageHead } from "@/components/ui/PageHead";
import { uz } from "@/lib/i18n/uz";

export const metadata: Metadata = { title: "Biz haqimizda", description: uz.about.body[0], alternates: { canonical: "/about" } };

export default function AboutPage() {
  return (
    <>
      <PageHead title={uz.about.title} intro={uz.about.since} />
      <div className="wrap grid gap-10 pb-24 lg:grid-cols-[1fr_24rem] lg:gap-20">
        <div className="max-w-2xl space-y-5 text-lg">
          {uz.about.body.map((p) => <p key={p}>{p}</p>)}
          <p className="font-bold">{uz.hours}</p>
          <div className="flex flex-wrap gap-3 pt-4">
            <Link href="/booking" className="btn btn-red">{uz.nav.book}</Link>
            <Link href="/portfolio" className="btn btn-line">{uz.home.portfolioAll}</Link>
          </div>
        </div>
        <div className="relative aspect-[4/5] overflow-hidden">
          <Image src="/images/interior.jpg" alt="Eshik qoplamasi ustida ish jarayoni" fill sizes="(min-width:1024px) 24rem, 100vw" className="object-cover" />
        </div>
      </div>
    </>
  );
}
