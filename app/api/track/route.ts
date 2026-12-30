import { sql } from '@/lib/server/db';
import { visitorId } from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

const TYPES = new Set(['pageview', 'click', 'scroll', 'popup_open', 'redirect', 'subscribe']);
const tag = (v: unknown) => (typeof v === 'string' ? v.toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || null : null);
const num = (v: unknown, min: number, max: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : null);
const str = (v: unknown, max: number) => (typeof v === 'string' && v ? v.slice(0, max) : null);

/** First-party, cookieless event intake. A page sends small batches: page views, clicks, scroll depth. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { events?: Record<string, unknown>[] } | null;
  const events = Array.isArray(body?.events) ? body.events.slice(0, 40) : [];
  if (!events.length) return new Response(null, { status: 204 });
  try {
  const visitor = await visitorId();
  for (const e of events) {
    const type = str(e.type, 20);
    const path = str(e.path, 200);
    if (!type || !TYPES.has(type) || !path?.startsWith('/')) continue;
    await sql('insert into events (type, path, visitor, referrer, device, x, y, target, value, campaign) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)', [
      type, path, visitor, str(e.referrer, 120), e.device === 'mobile' ? 'mobile' : 'desktop', num(e.x, 0, 1), num(e.y, 0, 1), str(e.target, 80), num(e.value, 0, 100000), tag(e.campaign),
    ]);
  }
  } catch (err) {
    console.error('track failed', String(err));
  }
  return new Response(null, { status: 204 });
}
