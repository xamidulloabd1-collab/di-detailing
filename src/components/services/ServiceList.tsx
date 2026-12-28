import Image from "next/image";
import Link from "next/link";
import type { Scalars } from "@prisma/orm-postgres/components/runtime";
import type { Models } from "@/prisma/contract";
type Service = Scalars<Models.public_Service>;
import { uz } from "@/lib/i18n/uz";
import { priceLabel } from "@/lib/format";

export function Placeholder() {
  return (
    <span className="grid h-full w-full place-items-center bg-[repeating-linear-gradient(135deg,#181818_0_10px,#141414_10px_20px)] p-2 text-center text-xs font-semibold text-silver">
      {uz.service.noImage}
    </span>
  );
}

export function ServiceList({ services }: { services: Service[] }) {
  return (
    <ul className="border-t border-line">
      {services.map((s) => (
        <li key={s.id} className="grid grid-cols-[6rem_1fr] gap-x-4 gap-y-4 border-b border-line py-6 md:grid-cols-[9rem_1fr] lg:grid-cols-[11rem_1fr_18rem] md:gap-x-8 md:py-8">
          <Link href={`/services/${s.slug}`} className="relative block aspect-[4/5] overflow-hidden" tabIndex={-1} aria-hidden="true">
            {s.imageUrl ? <Image src={s.imageUrl} alt="" fill sizes="11rem" className="object-cover" /> : <Placeholder />}
          </Link>
          <div>
            <h3 className="h3"><Link href={`/services/${s.slug}`} className="hover:text-red-text">{s.title}</Link></h3>
            <p className="mt-1 text-sm text-silver" lang="en">{s.titleEn}</p>
            <p className="mt-3 max-w-xl text-sm text-silver md:text-base">{s.shortDescription}</p>
            <ul className="mt-3 hidden list-disc pl-5 text-sm marker:text-red md:block">
              {(s.benefits ?? []).filter((b): b is string => b !== null).map((b) => <li key={b}>{b}</li>)}
            </ul>
          </div>
          <div className="col-span-2 flex flex-col gap-3 lg:col-span-1 lg:items-end lg:text-right">
            <p className="font-semibold">{priceLabel(s)}</p>
            <div className="flex gap-2">
              <Link href={`/services/${s.slug}`} className="btn btn-line btn-sm">{uz.service.details}</Link>
              <Link href={`/booking?service=${s.slug}`} className="btn btn-red btn-sm">{uz.service.book}</Link>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
