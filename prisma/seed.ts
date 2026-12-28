import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

const services = [
  { slug: "avtomobil-polirovkasi", title: "Avtomobil polirovkasi", titleEn: "Car Polishing", imageUrl: null,
    shortDescription: "Lak qatlamidagi mayda chiziqlarni kamaytirib, kuzov yaltiroqligini tiklaymiz.",
    description: "Polirovka lak qatlamidagi mayda chiziq, xiralik va yuvishdan qolgan izlarni kamaytiradi. Ish avval kuzovni tozalash va ko‘zdan kechirishdan boshlanadi, keyin lak holatiga mos usul tanlanadi.",
    benefits: ["Rang chuqurroq va tiniqroq ko‘rinadi", "Mayda chiziqlar sezilarli kamayadi", "Himoya qoplamasi uchun sirt tayyorlanadi"] },
  { slug: "keramik-qoplama", title: "Keramik qoplama", titleEn: "Ceramic Coating", imageUrl: null,
    shortDescription: "Kuzovga suv va kirni kamroq ushlaydigan himoya qatlami.",
    description: "Keramik qoplama tozalangan va tayyorlangan lak ustiga surtiladi. U suv va kirning sirtga yopishishini kamaytirib, avtomobilni parvarishlashni osonlashtiradi.",
    benefits: ["Suv tomchilari sirtdan oson sirg‘aladi", "Yuvish osonlashadi", "Kuzov yaltiroqligi uzoqroq saqlanadi"] },
  { slug: "kimyoviy-tozalash", title: "Kimyoviy tozalash", titleEn: "Chemical Cleaning", imageUrl: null,
    shortDescription: "O‘rindiq, shift va polni maxsus vositalar bilan chuqur tozalash.",
    description: "Salonning mato, charm va plastik qismlari materialga mos vositalar bilan tozalanadi. Kundalik tozalashda ketmaydigan dog‘ va hidlar bilan ishlanadi.",
    benefits: ["Dog‘ va o‘rnashgan kir tozalanadi", "Noxush hidlar kamayadi", "Har bir material uchun mos vosita"] },
  { slug: "salon-detailing", title: "Salon detailing", titleEn: "Interior Detailing", imageUrl: "/images/interior.jpg",
    shortDescription: "Panel, eshik qoplamalari va mayda detallargacha salon parvarishi.",
    description: "Salon qismlari diqqat bilan tozalanadi va tartibga keltiriladi. Kerak bo‘lsa, eshik qoplamalari va panel detallari yechilib, alohida ishlov beriladi.",
    benefits: ["Yetib borish qiyin joylar ham tozalanadi", "Plastik va charm parvarishlanadi", "Salon bir xil, toza ko‘rinishga keladi"] },
  { slug: "kuzov-detailing", title: "Kuzov detailing", titleEn: "Exterior Detailing", imageUrl: "/images/exterior.jpg",
    shortDescription: "Kuzov, disk va tashqi detallarni to‘liq tartibga keltirish.",
    description: "Kuzov, g‘ildirak disklari, oynalar va tashqi plastik detallar bosqichma-bosqich tozalanadi va parvarishlanadi.",
    benefits: ["Disk va ariqchalar tozalanadi", "Tashqi plastik yangilangan ko‘rinadi", "Avtomobil yaxlit, ozoda ko‘rinishga keladi"] },
  { slug: "shumoizolyatsiya", title: "Shumoizolyatsiya", titleEn: "Soundproofing", imageUrl: "/images/soundproofing.jpg",
    shortDescription: "Yo‘l, motor va g‘ildirak shovqinini kamaytiruvchi qatlamlar.",
    description: "Salon va kuzov qismlari yechilib, tebranish va shovqinni so‘ndiruvchi materiallar yopishtiriladi, so‘ng detallar joyiga o‘rnatiladi.",
    benefits: ["Salonda tinchlik ortadi", "Panel va metall titrashi kamayadi", "Musiqa tizimi tiniqroq eshitiladi"] },
  { slug: "alcantara-va-avtotkan", title: "Alcantara va avtotkan ishlari", titleEn: "Alcantara & Automotive Upholstery", imageUrl: "/images/alcantara.jpg",
    shortDescription: "Salon detallarini alcantara va avtomobil matolari bilan qoplash.",
    description: "Panel, shift, ustun va boshqa detallar tanlangan material bilan qoplanadi. Material va rang ish boshlanishidan oldin siz bilan kelishiladi.",
    benefits: ["Salonga o‘ziga xos ko‘rinish", "Yoqimli, sirpanmaydigan sirt", "Buyurtma bo‘yicha rang va chok"] },
];

async function main() {
  // Seeding never overwrites anything the administrator has edited.
  const ids = new Map<string, string>();
  for (const [i, s] of services.entries()) {
    const service = await db.service.upsert({ where: { slug: s.slug }, update: {}, create: { ...s, sortOrder: i + 1 } });
    ids.set(s.slug, service.id);
    await db.portfolioCategory.upsert({
      where: { slug: s.slug }, update: {},
      create: { slug: s.slug, name: s.title, serviceId: service.id, sortOrder: i + 1 },
    });
  }
  await db.businessSettings.upsert({
    where: { id: 1 }, update: {},
    create: {
      id: 1, businessName: "DI DETAILING 200", phone: "+998914712000",
      instagramUrl: "https://www.instagram.com/di_detailing_200/", telegramUrl: "https://t.me/di_detailing200bot",
      address: "G‘uzor tumani, Qashqadaryo viloyati, O‘zbekiston",
      description: "G‘uzor tumanidagi premium avtomobil detailing studiyasi.",
      heroVideoUrl: "/media/hero.mp4", heroImageUrl: "/images/hero-poster.jpg",
    },
  });

  if ((await db.portfolioItem.count()) === 0) {
    const cat = async (slug: string) => (await db.portfolioCategory.findUniqueOrThrow({ where: { slug } })).id;
    const sound = await cat("shumoizolyatsiya"), body = await cat("kuzov-detailing"), fabric = await cat("alcantara-va-avtotkan");
    await db.portfolioItem.createMany({ data: [
      { type: "VIDEO", title: "Damas: studiyadagi tayyor ko‘rinish", categoryId: body, isFeatured: true, sortOrder: 1,
        mediaUrl: "/media/detailing2.mp4", posterUrl: "/images/poster-detailing2.jpg" },
      { type: "VIDEO", title: "Shumoizolyatsiya va salon detallari ustida ish", categoryId: sound, isFeatured: true, sortOrder: 2,
        mediaUrl: "/media/detailing.mp4", posterUrl: "/images/poster-detailing.jpg" },
      { type: "VIDEO", title: "Priborlar uchun panelni mato bilan qoplash", categoryId: fabric, isFeatured: true, sortOrder: 3,
        mediaUrl: "/media/detailing%203.mp4", posterUrl: "/images/poster-detailing3.jpg" },
      { type: "BEFORE_AFTER", title: "Priborlar paneli: qoplashdan oldin va keyin", categoryId: fabric, isFeatured: true, sortOrder: 4,
        beforeUrl: "/images/pod-before.jpg", afterUrl: "/images/pod-after.jpg" },
      { type: "IMAGE", title: "Damas: orqa-yon ko‘rinish", categoryId: body, isFeatured: true, sortOrder: 5, mediaUrl: "/images/exterior-2.jpg" },
      { type: "IMAGE", title: "Kapotga shovqin so‘ndiruvchi material", categoryId: sound, sortOrder: 6, mediaUrl: "/images/soundproofing.jpg" },
    ] });
  }

  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if ((await db.admin.count()) === 0) {
    if (email && password && password.length >= 12) {
      await db.admin.create({ data: { email, passwordHash: await bcrypt.hash(password, 12) } });
      console.log(`Administrator created: ${email}`);
    } else {
      console.warn("No administrator created: set ADMIN_EMAIL and ADMIN_PASSWORD (12+ characters), then seed again.");
    }
  }
  console.log("Seed complete.");
}

main().finally(() => db.$disconnect());
