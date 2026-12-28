"use client";

import Image from "next/image";
import Link from "next/link";
import type { Service } from "@/generated/prisma/client";
import { uz } from "@/lib/i18n/uz";
import { priceLabel } from "@/lib/format";
import { Stagger, StaggerItem } from "@/components/ui/AnimateIn";

export function Placeholder() {
  return (
    <span className="grid h-full w-full place-items-center bg-[repeating-linear-gradient(135deg,#181818_0_10px,#141414_10px_20px)] p-2 text-center text-xs font-semibold text-silver">
      {uz.service.noImage}
    </span>
  );
}

export function ServiceList({ services }: { services: Service[] }) {
  return (
    <Stagger as="ul" className="border-t border-line" stagger={0.07}>
      {services.map((s) => (
        <StaggerItem key={s.id} as="li" className="group grid grid-cols-[6rem_1fr] gap-x-4 gap-y-4 border-b border-line py-6 transition-colors duration-300 hover:bg-white/[0.02] md:grid-cols-[9rem_1fr] md:gap-x-8 md:py-8 lg:grid-cols-[11rem_1fr_18rem]">
          <Link
            href={`/services/${s.slug}`}
            className="relative block aspect-[4/5] overflow-hidden"
            tabIndex={-1}
            aria-hidden="true"
          >
            {s.imageUrl ? (
              <Image
                src={s.imageUrl}
                alt=""
                fill
                sizes="11rem"
                className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
              />
            ) : (
              <Placeholder />
            )}
            <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/40 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
          </Link>
          <div>
            <h3 className="h3">
              <Link href={`/services/${s.slug}`} className="transition-colors duration-200 hover:text-red-text">
                {s.title}
              </Link>
            </h3>
            <p className="mt-1 text-sm text-silver" lang="en">
              {s.titleEn}
            </p>
            <p className="mt-3 max-w-xl text-sm text-silver md:text-base">{s.shortDescription}</p>
            <ul className="mt-3 hidden list-disc pl-5 text-sm marker:text-red md:block">
              {s.benefits.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          </div>
          <div className="col-span-2 flex flex-col gap-3 lg:col-span-1 lg:items-end lg:text-right">
            <p className="font-semibold">{priceLabel(s)}</p>
            <div className="flex gap-2">
              <Link href={`/services/${s.slug}`} className="btn btn-line btn-sm">
                {uz.service.details}
              </Link>
              <Link href={`/booking?service=${s.slug}`} className="btn btn-red btn-sm">
                {uz.service.book}
              </Link>
            </div>
          </div>
        </StaggerItem>
      ))}
    </Stagger>
  );
}
