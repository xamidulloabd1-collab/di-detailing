import type { Metadata } from "next";
import { PageHead } from "@/components/ui/PageHead";
import { ServiceList } from "@/components/services/ServiceList";
import { getServices } from "@/server/content";
import { uz } from "@/lib/i18n/uz";

export const metadata: Metadata = {
  title: "Xizmatlar: polirovka, keramik qoplama, shumoizolyatsiya",
  description: "G‘uzorda avtomobil polirovkasi, keramik qoplama, kimyoviy tozalash, shumoizolyatsiya va detailing xizmatlari.",
  alternates: { canonical: "/services" },
};

export default async function ServicesPage() {
  return (
    <>
      <PageHead title={uz.nav.services} intro={uz.service.intro} />
      <div className="wrap pb-24"><ServiceList services={await getServices()} /></div>
    </>
  );
}
