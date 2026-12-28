import { siteUrl } from "@/lib/site";
import type { getSettings } from "@/server/settings";

// Only verified facts: no street address, opening hours, prices or ratings.
export function JsonLd({ settings: s }: { settings: Awaited<ReturnType<typeof getSettings>> }) {
  const data = {
    "@context": "https://schema.org", "@type": "AutoRepair", name: s.businessName, url: siteUrl(),
    telephone: s.phone, image: `${siteUrl()}/images/exterior.jpg`, logo: `${siteUrl()}/logo/di-detailing-logo.png`,
    foundingDate: "2024",
    address: { "@type": "PostalAddress", addressLocality: "G‘uzor tumani", addressRegion: "Qashqadaryo viloyati", addressCountry: "UZ" },
    ...(s.latitude !== null && s.longitude !== null && { geo: { "@type": "GeoCoordinates", latitude: s.latitude, longitude: s.longitude } }),
    sameAs: [s.instagramUrl, s.facebookUrl, s.youtubeUrl, s.tiktokUrl].filter(Boolean),
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
