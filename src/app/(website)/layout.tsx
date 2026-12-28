import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Motion } from "@/components/ui/Motion";
import { getSettings } from "@/server/settings";
import { uz } from "@/lib/i18n/uz";

export default async function WebsiteLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  return (
    <Motion>
      <a href="#main" className="btn btn-red sr-only focus:not-sr-only focus:!fixed focus:left-2 focus:top-2 focus:z-50">{uz.nav.skip}</a>
      <Header name={s.businessName} />
      <main id="main">{children}</main>
      <Footer />
    </Motion>
  );
}
