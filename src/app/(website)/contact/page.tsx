import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/ui/PageHead";
import { ContactDetails } from "@/components/layout/ContactDetails";
import { getSettings } from "@/server/settings";
import { uz } from "@/lib/i18n/uz";

export const metadata: Metadata = { title: "Aloqa", description: "DI Detailing G‘uzor bilan bog‘lanish: telefon, Instagram, Telegram va onlayn buyurtma.", alternates: { canonical: "/contact" } };

export default async function ContactPage() {
  const s = await getSettings();
  return (
    <>
      <PageHead title={uz.contact.title} />
      <div className="wrap grid gap-10 pb-24 lg:grid-cols-2">
        <ContactDetails settings={s} />
        <div className="self-start bg-card p-8">
          <h2 className="h3">{uz.form.title}</h2>
          <p className="mt-3 text-silver">{uz.form.intro}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/booking" className="btn btn-red">{uz.nav.book}</Link>
            <a href={`tel:${s.phone}`} className="btn btn-line">{uz.contact.call}</a>
          </div>
        </div>
      </div>
    </>
  );
}
