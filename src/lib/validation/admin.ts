import { z } from "zod";
import { normalizeUzPhone } from "@/lib/phone";

const text = (min: number, max: number, label: string) =>
  z.string().trim().min(min, `${label}: kamida ${min} ta belgi.`).max(max, `${label}: ${max} belgidan oshmasin.`);
const optional = (max: number) => z.string().trim().max(max).transform((v) => v || null);

/** Only files hosted by this site may be referenced. */
export const mediaUrl = z.string().trim().max(300)
  .regex(/^$|^\/(uploads|images|media)\/[A-Za-z0-9._%\-]+$/, "Media fayl manzili noto‘g‘ri.")
  .transform((v) => v || null);

// The portfolio form only submits the upload fields that belong to the chosen type.
const typeMedia = mediaUrl.prefault("");

const money = z.string().trim().transform((v) => v.replace(/\s/g, ""))
  .refine((v) => v === "" || (/^\d{1,10}$/.test(v) && Number(v) <= 2_000_000_000), "Summa faqat musbat butun son bo‘lsin.")
  .transform((v) => (v === "" ? null : Number(v)));

const webUrl = z.string().trim().max(300)
  .refine((v) => v === "" || /^https:\/\/[^\s]+$/.test(v), "Havola https:// bilan boshlansin.");
const optionalUrl = webUrl.transform((v) => v || null);

const coordinate = (limit: number) => z.string().trim()
  .refine((v) => v === "" || (Number.isFinite(Number(v)) && Math.abs(Number(v)) <= limit), "Koordinata noto‘g‘ri.")
  .transform((v) => (v === "" ? null : Number(v)));

const checkbox = z.string().optional().transform((v) => v === "on");
const order = z.coerce.number().int().min(0).max(100000).default(0);

export const serviceSchema = z.object({
  title: text(2, 100, "Nomi"), titleEn: text(2, 100, "Inglizcha nomi"),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Manzil (slug): kichik lotin harflari, raqam va chiziqcha.").max(80),
  shortDescription: text(10, 200, "Qisqa tavsif"), description: text(10, 3000, "Tavsif"),
  benefits: z.string().max(1500).transform((v) => v.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 8)),
  price: money, priceFrom: checkbox,
  currency: z.enum(["UZS", "USD"]).default("UZS"),
  priceLightMin: money, priceLightMax: money, priceLargeMin: money, priceLargeMax: money,
  contactForPrice: checkbox,
  imageUrl: mediaUrl, isActive: checkbox, sortOrder: order,
});

export const portfolioSchema = z.object({
  type: z.enum(["IMAGE", "VIDEO", "BEFORE_AFTER"]),
  title: text(2, 140, "Sarlavha"), description: optional(1000),
  mediaUrl: typeMedia, posterUrl: typeMedia, beforeUrl: typeMedia, afterUrl: typeMedia,
  categoryId: optional(40), isFeatured: checkbox, isPublished: checkbox, sortOrder: order,
}).superRefine((v, ctx) => {
  if (v.type === "BEFORE_AFTER" && (!v.beforeUrl || !v.afterUrl))
    ctx.addIssue({ code: "custom", message: "Oldin va keyin suratlarining ikkalasini ham yuklang." });
  if (v.type !== "BEFORE_AFTER" && !v.mediaUrl)
    ctx.addIssue({ code: "custom", message: v.type === "VIDEO" ? "Video yuklang." : "Surat yuklang." });
});

export const reviewSchema = z.object({
  authorName: text(2, 80, "Ism"), body: text(5, 1000, "Sharh matni"),
  rating: z.enum(["", "1", "2", "3", "4", "5"]).transform((v) => (v ? Number(v) : null)),
  source: optional(120), isApproved: checkbox,
});

export const settingsSchema = z.object({
  businessName: text(2, 80, "Biznes nomi"),
  phone: z.string().trim().refine((v) => normalizeUzPhone(v) !== null, "Telefon raqami noto‘g‘ri.").transform((v) => normalizeUzPhone(v)!),
  instagramUrl: webUrl.refine(Boolean, "Instagram havolasi kerak."),
  telegramUrl: webUrl.refine(Boolean, "Telegram havolasi kerak."),
  address: text(5, 200, "Manzil"), description: text(10, 500, "Tavsif"),
  latitude: coordinate(90), longitude: coordinate(180),
  facebookUrl: optionalUrl, youtubeUrl: optionalUrl, tiktokUrl: optionalUrl,
  heroVideoUrl: mediaUrl, heroImageUrl: mediaUrl,
});

export const orderEditSchema = z.object({ amount: money, internalNotes: optional(3000) });
export const passwordSchema = z.object({
  current: z.string().min(1, "Joriy parolni kiriting.").max(200),
  next: z.string().min(12, "Yangi parol kamida 12 belgidan iborat bo‘lsin.").max(72, "Parol 72 belgidan oshmasin."),
});
