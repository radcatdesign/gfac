import 'server-only';
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { cookies, headers } from 'next/headers';

/**
 * Admin sign-in: one password, set as ADMIN_PASSWORD in the host's environment (never in the repo).
 * A signed, http-only cookie keeps the session for 12 hours.
 */
const COOKIE = 'gf_admin';
const HOURS = 12;

const secret = () => process.env.ADMIN_SESSION_SECRET || `gf:${process.env.ADMIN_PASSWORD || ''}`;
const sign = (payload: string) => createHmac('sha256', secret()).update(payload).digest('hex');

export function passwordConfigured() {
  return Boolean(process.env.ADMIN_PASSWORD);
}

export function checkPassword(input: string) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  const a = createHash('sha256').update(input).digest();
  const b = createHash('sha256').update(expected).digest();
  return timingSafeEqual(a, b);
}

export async function startSession() {
  const exp = String(Date.now() + HOURS * 3600_000);
  (await cookies()).set(COOKIE, `${exp}.${sign(exp)}`, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: HOURS * 3600,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

export async function isAdmin() {
  if (!passwordConfigured()) return false;
  const value = (await cookies()).get(COOKIE)?.value;
  if (!value) return false;
  const [exp, mac] = value.split('.');
  if (!exp || !mac || Number(exp) < Date.now()) return false;
  const good = sign(exp);
  return mac.length === good.length && timingSafeEqual(Buffer.from(mac), Buffer.from(good));
}

export const unauthorized = () => Response.json({ error: 'unauthorized' }, { status: 401 });

/**
 * Cookieless visitor id: a hash of IP + browser + a salt that changes every day.
 * The IP itself is never stored, and a visitor cannot be followed from one day to the next.
 */
export async function visitorId() {
  const h = await headers();
  const ip = (h.get('x-forwarded-for') || '').split(',')[0].trim() || h.get('x-real-ip') || 'local';
  const day = new Date().toISOString().slice(0, 10);
  return createHash('sha256').update(`${ip}|${h.get('user-agent') || ''}|${day}|${secret()}`).digest('hex').slice(0, 16);
}
