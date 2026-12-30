import { sql } from '@/lib/server/db';
import { isAdmin, unauthorized } from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

const n = (v: unknown) => Number(v ?? 0);
const TZ = 'America/Indiana/Indianapolis';

/** What is happening on the site right now. The admin panel asks again every few seconds. */
export async function GET() {
  if (!(await isAdmin())) return unauthorized();
  const [active, minutes, pages, sources, devices, feed, today, leadsToday] = await Promise.all([
    sql("select count(distinct visitor) as visitors from events where ts > now() - interval '5 minutes'"),
    sql("select floor(extract(epoch from (now() - ts)) / 60)::int as ago, count(*) filter (where type = 'pageview') as views, count(distinct visitor) as visitors from events where ts > now() - interval '30 minutes' group by 1"),
    sql("select path as name, count(distinct visitor) as visitors from events where ts > now() - interval '5 minutes' group by 1 order by 2 desc limit 8"),
    sql("select coalesce(nullif(campaign, ''), nullif(referrer, ''), 'Direct') as name, count(distinct visitor) as visitors from events where type = 'pageview' and ts > now() - interval '30 minutes' group by 1 order by 2 desc limit 8"),
    sql("select device as name, count(distinct visitor) as visitors from events where device is not null and ts > now() - interval '5 minutes' group by 1 order by 2 desc"),
    sql("select ts, type, path, device, target, referrer, campaign, left(visitor, 6) as who from events where type in ('pageview', 'popup_open', 'lead', 'request', 'redirect', 'subscribe') or (type = 'click' and target is not null) order by ts desc limit 30"),
    sql(`select count(*) filter (where type = 'pageview') as views, count(distinct visitor) as visitors from events where ts >= date_trunc('day', now() at time zone '${TZ}') at time zone '${TZ}'`),
    sql(`select (select count(*) from leads where created_at >= date_trunc('day', now() at time zone '${TZ}') at time zone '${TZ}') + (select count(*) from requests where created_at >= date_trunc('day', now() at time zone '${TZ}') at time zone '${TZ}') as total`),
  ]);
  const byMinute = new Map(minutes.map((r) => [n(r.ago), r]));
  return Response.json({
    at: new Date().toISOString(),
    active: n(active[0]?.visitors),
    today: { visitors: n(today[0]?.visitors), views: n(today[0]?.views), leads: n(leadsToday[0]?.total) },
    // Oldest minute first, the current minute last.
    minutes: Array.from({ length: 30 }, (_, i) => 29 - i).map((ago) => ({ ago, views: n(byMinute.get(ago)?.views), visitors: n(byMinute.get(ago)?.visitors) })),
    pages: pages.map((r) => ({ name: r.name, value: n(r.visitors) })),
    sources: sources.map((r) => ({ name: r.name, value: n(r.visitors) })),
    devices: devices.map((r) => ({ name: r.name, value: n(r.visitors) })),
    feed,
  });
}
