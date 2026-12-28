import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "di_session";
export const SESSION_SECONDS = 60 * 60 * 12;

function key(secret: string | undefined) {
  if (!secret || secret.length < 32) throw new Error("AUTH_SECRET must be at least 32 characters");
  return new TextEncoder().encode(secret);
}

export function signSession(adminId: string, version: number, secret: string | undefined) {
  return new SignJWT({ v: version })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(adminId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_SECONDS}s`)
    .sign(key(secret));
}

export async function readSession(token: string | undefined, secret: string | undefined) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(secret), { algorithms: ["HS256"] });
    return payload.sub ? { adminId: payload.sub, version: Number(payload.v) } : null;
  } catch {
    return null;
  }
}
