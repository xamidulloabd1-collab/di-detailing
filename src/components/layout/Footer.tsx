import Image from "next/image";
import Link from "next/link";
import { uz } from "@/lib/i18n/uz";
import { formatPhone } from "@/lib/phone";
import { getSettings } from "@/server/settings";

export async function Footer() {
  const s = await getSettings();
  const social = [
    { label: "Instagram", url: s.instagramUrl }, { label: "Telegram", url: s.telegramUrl },
    { label: "Facebook", url: s.facebookUrl }, { label: "YouTube", url: s.youtubeUrl }, { label: "TikTok", url: s.tiktokUrl },
  ].filter((x) => x.url);
  return (
    <footer className="border-t border-line bg-dark">
      <div className="wrap grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Image src="/logo/di-detailing-logo.png" alt={s.businessName} width={75} height={75} className="rounded-full" />
          <p className="mt-4 max-w-sm text-silver">{s.description}</p>
        </div>
        <div className="space-y-2 text-silver">
          <a href={`tel:${s.phone}`} className="block text-lg font-bold text-white">{formatPhone(s.phone)}</a>
          <p>{s.address}</p>
          <p>{uz.hours}</p>
        </div>
        <ul className="space-y-2">
          {social.map((x) => <li key={x.label}><a className="hover:text-red-text" href={x.url!} target="_blank" rel="noopener noreferrer">{x.label}</a></li>)}
          <li><Link className="hover:text-red-text" href="/privacy">{uz.footer.privacy}</Link></li>
        </ul>
      </div>
      <p className="wrap border-t border-line py-5 text-sm text-silver">© {new Date().getFullYear()} {s.businessName}. {uz.footer.rights}</p>
    </footer>
  );
}
