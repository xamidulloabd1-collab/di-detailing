import type { Metadata, Viewport } from "next";
import "@fontsource-variable/archivo/wdth.css";
import "./globals.css";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "DI Detailing G‘uzor — avtomobil polirovkasi va keramik qoplama", template: "%s | DI Detailing G‘uzor" },
  description: "DI DETAILING 200: G‘uzorda avtomobil polirovkasi, keramik qoplama, kimyoviy tozalash, shumoizolyatsiya, salon va kuzov detailing.",
  icons: { icon: "/icons/icon-32.png", apple: "/icons/icon-150.png" },
  openGraph: { siteName: "DI DETAILING 200", locale: "uz_UZ", type: "website", images: ["/images/exterior.jpg"] },
};

export const viewport: Viewport = { themeColor: "#080808" };
// Content comes from the database and is editable at any time.
export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uz-Latn" data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
