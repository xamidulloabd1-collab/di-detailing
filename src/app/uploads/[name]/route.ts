import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { UPLOAD_NAME, UPLOAD_TYPES, uploadDir } from "@/lib/storage";

/** Serves admin uploads (files added after build are not served from /public). Supports seeking. */
export async function GET(req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!UPLOAD_NAME.test(name)) return new Response(null, { status: 404 });
  const file = path.join(/* turbopackIgnore: true */ uploadDir(), name);
  const info = await stat(file).catch(() => null);
  if (!info) return new Response(null, { status: 404 });

  const headers: Record<string, string> = {
    "content-type": UPLOAD_TYPES[name.split(".").pop()!]!,
    "cache-control": "public, max-age=31536000, immutable",
    "accept-ranges": "bytes",
  };
  let start = 0, end = info.size - 1, status = 200;
  const m = req.headers.get("range")?.match(/^bytes=(\d*)-(\d*)$/);
  if (m && (m[1] || m[2])) {
    if (m[1]) { start = Number(m[1]); if (m[2]) end = Math.min(Number(m[2]), end); }
    else start = Math.max(0, info.size - Number(m[2]));
    if (start > end) return new Response(null, { status: 416, headers: { "content-range": `bytes */${info.size}` } });
    status = 206;
    headers["content-range"] = `bytes ${start}-${end}/${info.size}`;
  }
  headers["content-length"] = String(end - start + 1);
  return new Response(Readable.toWeb(createReadStream(file, { start, end })) as ReadableStream, { status, headers });
}
