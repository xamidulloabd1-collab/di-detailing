import { uz } from "@/lib/i18n/uz";

const group = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

export function formatSum(amount: number): string {
  return `${group(amount)} so\u2018m`;
}

export function formatUsd(amount: number): string {
  return `$${group(amount)}`;
}

type PriceFields = {
  price: number | null;
  priceFrom: boolean;
  currency?: "UZS" | "USD" | null;
  priceLightMin?: number | null;
  priceLightMax?: number | null;
  priceLargeMin?: number | null;
  priceLargeMax?: number | null;
  contactForPrice?: boolean | null;
};

function unit(currency: "UZS" | "USD" | null | undefined, n: number): string {
  return currency === "USD" ? formatUsd(n) : formatSum(n);
}

function range(
  currency: "UZS" | "USD" | null | undefined,
  min: number | null | undefined,
  max: number | null | undefined,
): string | null {
  if (min == null && max == null) return null;
  if (min != null && max != null && min !== max) return `${unit(currency, min)}\u2013${unit(currency, max)}`;
  return unit(currency, (min ?? max)!);
}

/** Human-readable price label for a service. Never converts currencies. */
export function priceLabel(s: PriceFields): string {
  if (s.contactForPrice) return uz.price.unavailable;

  const light = range(s.currency, s.priceLightMin, s.priceLightMax);
  const large = range(s.currency, s.priceLargeMin, s.priceLargeMax);

  if (light && large) {
    return `Yengil: ${light} \u00b7 Katta: ${large}`;
  }
  if (light) return light;
  if (large) return large;

  // Legacy single price
  if (s.price === null) return uz.price.unavailable;
  const base = unit(s.currency, s.price);
  return s.priceFrom ? `${base}dan boshlab` : base;
}

const dt = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Tashkent",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

export function formatDate(d: Date): string {
  const p = Object.fromEntries(dt.formatToParts(d).map((x) => [x.type, x.value]));
  return `${p.day}.${p.month}.${p.year} ${p.hour}:${p.minute}`;
}
