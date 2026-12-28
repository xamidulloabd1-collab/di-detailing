import type { Metadata } from "next";
import { PageHead } from "@/components/ui/PageHead";
import { getSettings } from "@/server/settings";
import { formatPhone } from "@/lib/phone";
import { uz } from "@/lib/i18n/uz";

export const metadata: Metadata = { title: "Maxfiylik siyosati", alternates: { canonical: "/privacy" } };

export default async function PrivacyPage() {
  const s = await getSettings();
  const sections = [
    ["Qanday ma’lumot yig‘amiz", "Buyurtma shaklida siz yozgan ism, telefon raqami, tanlangan xizmat va izoh saqlanadi. Spamdan himoyalanish uchun IP manzil qisqa muddatga (bir soatdan ko‘p bo‘lmagan) qayd etilishi mumkin."],
    ["Nima uchun ishlatamiz", "Siz bilan bog‘lanish, vaqt va narxni kelishish, buyurtmani bajarish hamda buyurtmalar tarixini yuritish uchun."],
    ["Kimlarga uzatiladi", "Buyurtma haqida xabar studiya administratoriga Telegram orqali yuboriladi. Ma’lumotlaringiz sotilmaydi va reklama maqsadida uchinchi shaxslarga berilmaydi."],
    ["Cookie fayllar", "Saytda reklama yoki kuzatuv cookie fayllari ishlatilmaydi. Faqat administrator paneliga kirish uchun texnik cookie qo‘llanadi."],
    ["Sizning huquqlaringiz", `Ma’lumotlaringizni ko‘rish, tuzatish yoki o‘chirishni so‘rash uchun ${formatPhone(s.phone)} raqamiga murojaat qiling.`],
  ];
  return (
    <>
      <PageHead title={uz.footer.privacy} />
      <div className="wrap max-w-3xl pb-24">
        {sections.map(([h, p]) => (
          <section key={h} className="border-t border-line py-6">
            <h2 className="h3">{h}</h2>
            <p className="mt-3 text-silver">{p}</p>
          </section>
        ))}
      </div>
    </>
  );
}
