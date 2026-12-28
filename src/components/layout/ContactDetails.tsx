import { uz } from "@/lib/i18n/uz";
import { formatPhone } from "@/lib/phone";
import type { getSettings } from "@/server/settings";

export function ContactDetails({ settings: s }: { settings: Awaited<ReturnType<typeof getSettings>> }) {
  const map = s.latitude !== null && s.longitude !== null
    ? `https://www.google.com/maps/search/?api=1&query=${s.latitude},${s.longitude}` : null;
  const row = "grid gap-1 border-t border-line py-4 sm:grid-cols-[9rem_1fr]";
  return (
    <dl>
      <div className={row}><dt className="text-silver">{uz.contact.phone}</dt><dd><a className="text-xl font-bold" href={`tel:${s.phone}`}>{formatPhone(s.phone)}</a></dd></div>
      <div className={row}><dt className="text-silver">{uz.contact.address}</dt><dd>{s.address}{map && <a className="link mt-2 block" href={map} target="_blank" rel="noopener noreferrer">{uz.contact.map}</a>}</dd></div>
      <div className={row}><dt className="text-silver">{uz.contact.hours}</dt><dd>{uz.hours}</dd></div>
      <div className={row}><dt className="text-silver">{uz.contact.instagram}</dt><dd><a className="link" href={s.instagramUrl} target="_blank" rel="noopener noreferrer">Instagram sahifasi</a></dd></div>
      <div className={row}><dt className="text-silver">{uz.contact.telegram}</dt><dd><a className="link" href={s.telegramUrl} target="_blank" rel="noopener noreferrer">Telegram</a></dd></div>
    </dl>
  );
}
