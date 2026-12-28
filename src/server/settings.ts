import "server-only";
import { cache } from "react";
import { db } from "@/lib/db";

export const DEFAULT_SETTINGS = {
  businessName: "DI DETAILING 200",
  phone: "+998914712000",
  instagramUrl: "https://www.instagram.com/di_detailing_200/",
  telegramUrl: "https://t.me/di_detailing200bot",
  address: "G‘uzor tumani, Qashqadaryo viloyati, O‘zbekiston",
  description: "G‘uzor tumanidagi premium avtomobil detailing studiyasi.",
  latitude: null as number | null,
  longitude: null as number | null,
  facebookUrl: null as string | null,
  youtubeUrl: null as string | null,
  tiktokUrl: null as string | null,
  heroVideoUrl: "/media/hero.mp4" as string | null,
  heroImageUrl: "/images/hero-poster.jpg" as string | null,
};

export const getSettings = cache(async () =>
  (await db.businessSettings.findUnique({ where: { id: 1 } })) ?? { id: 1, ...DEFAULT_SETTINGS, updatedAt: new Date(0) },
);
