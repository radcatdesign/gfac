import { sql } from '@/lib/server/db';
import { isAdmin, unauthorized } from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

const n = (v: unknown) => Number(v ?? 0);

export async function GET(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const days = Math.min(365, Math.max(1, Number(new URL(req.url).searchParams.get('days')) || 30));
  const since = `ts > now() - ($1 || ' days')::interval`;
  const p = [String(days)];

  const [daily, totals, referrers, devices, pages, targets, scroll, funnel, leads] = await Promise.all([
    sql(`select to_char(date_trunc('day', ts), 'YYYY-MM-DD') as day, count(*) as views, count(distinct visitor) as visitors from events where type = 'pageview' and ${since} group by 1 order by 1`, p),
    sql(`select count(*) as views, count(distinct visitor) as visitors from events where type = 'pageview' and ${since}`, p),
    sql(`select coalesce(nullif(referrer, ''), 'Direct') as name, count(distinct visitor) as visitors from events where type = 'pageview' and ${since} group by 1 order by 2 desc limit 8`, p),
    sql(`select device as name, count(distinct visitor) as visitors from events where type = 'pageview' and ${since} group by 1 order by 2 desc`, p),
    sql(`select path as name, count(*) as views from events where type = 'pageview' and ${since} group by 1 order by 2 desc limit 8`, p),
    sql(`select target as name, count(*) as clicks from events where type = 'click' and target is not null and ${since} group by 1 order by 2 desc limit 10`, p),
    sql(`select coalesce(round(avg(value)), 0) as avg from events where type = 'scroll' and ${since}`, p),
    sql(`select type, count(distinct visitor) as visitors from events where type in ('pageview', 'popup_open', 'lead', 'redirect') and ${since} group by 1`, p),
    sql(`select (select count(*) from leads where created_at > now() - ($1 || ' days')::interval) + (select count(*) from requests where created_at > now() - ($1 || ' days')::interval) as total`, p),
  ]);
  const step = (type: string) => n(funnel.find((r) => r.type === type)?.visitors);
  return Response.json({
    days,
    visitors: n(totals[0]?.visitors),
    views: n(totals[0]?.views),
    leads: n(leads[0]?.total),
    avgScroll: n(scroll[0]?.avg),
    daily: daily.map((r) => ({ day: r.day, views: n(r.views), visitors: n(r.visitors) })),
    referrers: referrers.map((r) => ({ name: r.name, value: n(r.visitors) })),
    devices: devices.map((r) => ({ name: r.name, value: n(r.visitors) })),
    pages: pages.map((r) => ({ name: r.name, value: n(r.views) })),
    targets: targets.map((r) => ({ name: r.name, value: n(r.clicks) })),
    funnel: [
      { name: 'Visited the site', value: step('pageview') },
      { name: 'Opened the join popup', value: step('popup_open') },
      { name: 'Left their details', value: step('lead') },
      { name: 'Sent to checkout', value: step('redirect') },
    ],
  });
}
