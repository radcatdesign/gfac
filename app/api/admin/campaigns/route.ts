import { sql } from '@/lib/server/db';
import { isAdmin, unauthorized } from '@/lib/server/auth';
import { isUnlocked, locked } from '@/lib/server/plan';

export const dynamic = 'force-dynamic';

const n = (v: unknown) => Number(v ?? 0);
const text = (v: unknown, max: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
const slugify = (v: string) => v.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50);

/** Every campaign with its results: the ones created here, plus any other campaign tag seen in incoming links. */
export async function GET(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  if (!isUnlocked('campaigns')) return locked('campaigns');
  const days = Math.min(365, Math.max(1, Number(new URL(req.url).searchParams.get('days')) || 30));
  const p = [String(days)];
  const [defined, traffic, leads] = await Promise.all([
    sql('select id, created_at, name, slug, source, medium, path, notes from campaigns order by created_at desc'),
    sql(`select campaign,
           count(distinct visitor) filter (where type = 'pageview') as visitors,
           count(*) filter (where type = 'pageview') as views,
           count(distinct visitor) filter (where type = 'popup_open') as popups,
           count(distinct visitor) filter (where type = 'redirect') as checkouts
         from events where campaign is not null and ts > now() - ($1 || ' days')::interval group by 1`, p),
    sql(`select campaign, count(*) as leads from (select campaign, created_at from leads union all select campaign, created_at from requests) all_leads where campaign is not null and created_at > now() - ($1 || ' days')::interval group by 1`, p),
  ]);
  const stats = (slug: string) => {
    const t = traffic.find((r) => r.campaign === slug);
    const visitors = n(t?.visitors);
    const got = n(leads.find((r) => r.campaign === slug)?.leads);
    return { visitors, views: n(t?.views), popups: n(t?.popups), checkouts: n(t?.checkouts), leads: got, rate: visitors ? Math.round((got / visitors) * 1000) / 10 : 0 };
  };
  const known = new Set(defined.map((c) => c.slug));
  const seen = [...new Set([...traffic.map((r) => String(r.campaign)), ...leads.map((r) => String(r.campaign))])].filter((s) => !known.has(s));
  return Response.json({
    days,
    campaigns: [
      ...defined.map((c) => ({ ...c, ...stats(String(c.slug)) })),
      ...seen.map((slug) => ({ id: null, created_at: null, name: slug, slug, source: null, medium: null, path: '/', notes: null, ...stats(slug) })),
    ],
  });
}

export async function POST(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  if (!isUnlocked('campaigns')) return locked('campaigns');
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const name = text(body.name, 80);
  if (!name) return Response.json({ error: 'Give the campaign a name.' }, { status: 400 });
  const path = text(body.path, 120);
  const base = slugify(name) || 'campaign';
  let slug = base;
  for (let i = 2; (await sql('select 1 from campaigns where slug = $1', [slug])).length; i++) slug = `${base}-${i}`;
  await sql('insert into campaigns (name, slug, source, medium, path, notes) values ($1,$2,$3,$4,$5,$6)', [
    name, slug, slugify(text(body.source, 40) || '') || null, slugify(text(body.medium, 40) || '') || null, path?.startsWith('/') ? path : '/', text(body.notes, 300),
  ]);
  return GET(req);
}

/** Removes the campaign from this list. Visits and leads already recorded under its tag are kept. */
export async function DELETE(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  if (!isUnlocked('campaigns')) return locked('campaigns');
  await sql('delete from campaigns where id = $1', [Number(new URL(req.url).searchParams.get('id')) || 0]);
  return GET(req);
}
