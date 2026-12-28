import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse, type NextRequest } from "next/server";
import sharp from "sharp";
import { getAdmin } from "@/lib/auth";
import { isSameOrigin } from "@/lib/origin";
import { uploadDir } from "@/lib/storage";

const MB = 1024 * 1024;
const MAX_IMAGE = 15 * MB;
const MAX_VIDEO = 100 * MB;
const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return fail("So‘rov rad etildi.", 403);
  if (!(await getAdmin())) return fail("Qayta tizimga kiring.", 401);
  // Reject oversized bodies before buffering them.
  const length = Number(req.headers.get("content-length"));
  if (!length || length > MAX_VIDEO + MB) return fail("Fayl hajmi 100 MB dan oshmasin.", 413);

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  const kind = form?.get("kind");
  if (!(file instanceof File) || (kind !== "image" && kind !== "video")) return fail("Fayl tanlanmagan.");
  const data = Buffer.from(await file.arrayBuffer());

  let out: Buffer, ext: string;
  if (kind === "image") {
    if (data.length > MAX_IMAGE) return fail("Surat hajmi 15 MB dan oshmasin.", 413);
    try {
      const meta = await sharp(data).metadata();
      if (!["jpeg", "png", "webp"].includes(meta.format ?? "")) return fail("Faqat JPG, PNG yoki WEBP surat yuklang.");
      // Re-encoding drops EXIF (including GPS) and anything hidden in the file.
      out = await sharp(data).rotate().resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
      ext = "webp";
    } catch {
      return fail("Surat o‘qilmadi. Boshqa fayl tanlang.");
    }
  } else {
    if (data.length > MAX_VIDEO) return fail("Video hajmi 100 MB dan oshmasin.", 413);
    // Check the file signature, not the name or the browser-supplied type.
    if (data.subarray(4, 8).toString("latin1") === "ftyp") ext = "mp4";
    else if (data.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))) ext = "webm";
    else return fail("Faqat MP4 yoki WEBM video yuklang.");
    out = data;
  }

  const name = `${randomUUID()}.${ext}`;
  await mkdir(uploadDir(), { recursive: true });
  await writeFile(path.join(/* turbopackIgnore: true */ uploadDir(), name), out, { flag: "wx" });
  return NextResponse.json({ url: `/uploads/${name}` });
}
