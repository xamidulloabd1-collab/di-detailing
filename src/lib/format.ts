import { uz } from "@/lib/i18n/uz";

const group = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

export function formatSum(amount: number): string {
  return `${group(amount)} so‘m`;
}

export function priceLabel(s: { price: number | null; priceFrom: boolean }): string {
  if (s.price === null) return uz.price.unavailable;
  return s.priceFrom ? `${formatSum(s.price)}dan boshlab` : formatSum(s.price);
}

const dt = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Tashkent", day: "2-digit", month: "2-digit", year: "numeric",
  hour: "2-digit", minute: "2-digit", hour12: false,
});

export function formatDate(d: Date): string {
  const p = Object.fromEntries(dt.formatToParts(d).map((x) => [x.type, x.value]));
  return `${p.day}.${p.month}.${p.year} ${p.hour}:${p.minute}`;
}
