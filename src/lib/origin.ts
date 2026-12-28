/** CSRF defence for route handlers: browsers always send Origin on cross-site POSTs. */
export function isSameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  const allowed = new Set<string>();
  if (process.env.SITE_URL) allowed.add(new URL(process.env.SITE_URL).host);
  const host = req.headers.get("host");
  if (host) allowed.add(host);
  try { return allowed.has(new URL(origin).host); } catch { return false; }
}
