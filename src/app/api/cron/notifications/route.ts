import { NextResponse, type NextRequest } from "next/server";
import { secretMatches } from "@/lib/secret";
import { retryDueNotifications } from "@/server/notifications";

export async function POST(req: NextRequest) {
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? null;
  if (!secretMatches(token, process.env.CRON_SECRET)) return NextResponse.json({ ok: false }, { status: 401 });
  return NextResponse.json({ ok: true, ...(await retryDueNotifications()) });
}
