import { after, NextResponse, type NextRequest } from "next/server";
import { bookingSchema } from "@/lib/validation/booking";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { createOrder, UnknownServiceError } from "@/server/orders";
import { deliverNotification } from "@/server/notifications";
import { normalizeUzPhone } from "@/lib/phone";
import { isSameOrigin } from "@/lib/origin";
import { uz } from "@/lib/i18n/uz";

const fail = (error: string, status: number, fields?: Record<string, string>) =>
  NextResponse.json({ ok: false, error, fields }, { status });

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return fail(uz.errors.invalid, 403);
  if (!req.headers.get("content-type")?.startsWith("application/json")) return fail(uz.errors.invalid, 415);
  try {
    const raw = await req.text();
    if (raw.length > 5000) return fail(uz.errors.invalid, 413);
    let body: unknown;
    try { body = JSON.parse(raw); } catch { return fail(uz.errors.invalid, 400); }

    const ip = await clientIp();
    if (ip && !(await rateLimit(`book:ip:${ip}`, 8, 600))) return fail(uz.errors.rate, 429);

    const parsed = bookingSchema.safeParse(body);
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const i of parsed.error.issues) fields[String(i.path[0])] ??= i.message;
      return fail(uz.errors.invalid, 422, fields);
    }
    // Bots that fill the hidden field get a plausible answer and nothing is stored.
    if (parsed.data.website) return NextResponse.json({ ok: true, orderNumber: null });

    const phone = normalizeUzPhone(parsed.data.customerPhone)!;
    if (!(await rateLimit(`book:phone:${phone}`, 5, 600)) || !(await rateLimit("book:all", 200, 3600)))
      return fail(uz.errors.rate, 429);

    const { orderNumber, notificationId } = await createOrder(parsed.data);
    if (notificationId) after(() => deliverNotification(notificationId));
    return NextResponse.json({ ok: true, orderNumber });
  } catch (e) {
    if (e instanceof UnknownServiceError) return fail(uz.errors.invalid, 422, { serviceId: uz.errors.service });
    console.error("[booking]", e instanceof Error ? e.message : e);
    return fail(uz.errors.server, 500);
  }
}
