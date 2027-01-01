import { cookies } from "next/headers";

// Ticket MFA signé HMAC (Web Crypto — compatible Edge middleware et Node).
// Prouve « mot de passe vérifié » puis « second facteur vérifié » sans
// jamais transporter le mot de passe.

export const MFA_TICKET_COOKIE = "vs_mfa_ticket";
const TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_ATTEMPTS = 5;

export type MfaStage = "pwd" | "mfa" | "reset";

export type TicketPayload = {
  uid: string;
  stage: MfaStage;
  attempts: number;
  exp: number;
};

function secret(): string {
  return process.env.AUTH_SECRET ?? "dev-only-insecure-key-change-me";
}

function toB64Url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64Url(s: string): Uint8Array {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function hmacSign(data: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(`mfa:${data}`)
  );
  return new Uint8Array(sig);
}

export async function createTicket(
  uid: string,
  stage: MfaStage,
  attempts = 0,
  ttlMs = TTL_MS
): Promise<string> {
  const payload: TicketPayload = {
    uid,
    stage,
    attempts,
    exp: Date.now() + ttlMs,
  };
  const data = toB64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const sig = toB64Url(await hmacSign(data));
  return `${data}.${sig}`;
}

export async function verifyTicket(
  ticket: string | undefined | null
): Promise<TicketPayload | null> {
  if (!ticket) return null;
  const [data, sig] = ticket.split(".");
  if (!data || !sig) return null;
  const expected = await hmacSign(data);
  const provided = fromB64Url(sig);
  if (!timingSafeEqual(provided, expected)) return null;
  try {
    const payload = JSON.parse(
      new TextDecoder().decode(fromB64Url(data))
    ) as TicketPayload;
    if (typeof payload.uid !== "string" || payload.exp < Date.now()) return null;
    if (payload.attempts > MAX_ATTEMPTS) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function bumpAttempts(ticket: string): Promise<string | null> {
  const payload = await verifyTicket(ticket);
  if (!payload) return null;
  return createTicket(payload.uid, payload.stage, payload.attempts + 1);
}

export async function setMfaTicket(ticket: string, maxAgeSeconds?: number) {
  const store = await cookies();
  store.set(MFA_TICKET_COOKIE, ticket, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeSeconds ?? Math.floor(TTL_MS / 1000),
  });
}

export async function getMfaTicket(): Promise<TicketPayload | null> {
  const store = await cookies();
  return verifyTicket(store.get(MFA_TICKET_COOKIE)?.value);
}

export async function clearMfaTicket() {
  const store = await cookies();
  store.delete(MFA_TICKET_COOKIE);
}
