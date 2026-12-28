import type { Metadata } from "next";
import { BookingForm } from "@/components/booking/BookingForm";
import { getServices } from "@/server/content";
import { getSettings } from "@/server/settings";
import { formatPhone } from "@/lib/phone";
import { uz } from "@/lib/i18n/uz";

export const metadata: Metadata = { title: "Buyurtma berish", description: "DI Detailing G‘uzor xizmatlariga onlayn buyurtma bering.", alternates: { canonical: "/booking" } };

export default async function BookingPage({ searchParams }: { searchParams: Promise<{ service?: string }> }) {
  const [{ service }, services, s] = await Promise.all([searchParams, getServices(), getSettings()]);
  const selected = services.find((x) => x.slug === service)?.id;
  return (
    <div className="wrap grid gap-10 pb-24 pt-28 md:pt-36 lg:grid-cols-[1fr_32rem] lg:gap-20">
      <div>
        <h1 className="h1">{uz.form.title}</h1>
        <p className="lead mt-5">{uz.form.intro}</p>
        <hr className="tube my-8 max-w-sm" />
        <a href={`tel:${s.phone}`} className="block text-2xl font-bold">{formatPhone(s.phone)}</a>
        <p className="mt-2 text-silver">{uz.hours}</p>
      </div>
      {/* key: a different ?service= must reset the preselected value */}
      <BookingForm key={selected ?? "none"} services={services.map(({ id, title }) => ({ id, title }))} selected={selected} />
    </div>
  );
}
