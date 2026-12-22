import { sql } from '@/lib/server/db';
import { isAdmin, unauthorized } from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

/** Click positions for one page and device class, as fractions of the page width and height. */
export async function GET(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const q = new URL(req.url).searchParams;
  const days = Math.min(365, Math.max(1, Number(q.get('days')) || 30));
  const device = q.get('device') === 'mobile' ? 'mobile' : 'desktop';
  const path = q.get('path') || '/';
  const [points, depth] = await Promise.all([
    sql(`select x, y from events where type = 'click' and path = $2 and device = $3 and x is not null and y is not null and ts > now() - ($1 || ' days')::interval order by ts desc limit 5000`, [String(days), path, device]),
    sql(`select value from events where type = 'scroll' and path = $2 and device = $3 and ts > now() - ($1 || ' days')::interval limit 20000`, [String(days), path, device]),
  ]);
  // Share of visits that reached each 10% of the page.
  const reach = Array.from({ length: 10 }, (_, i) => depth.filter((d) => Number(d.value) >= (i + 1) * 10).length);
  return Response.json({ points: points.map((r) => [Number(r.x), Number(r.y)]), reach, visits: depth.length });
}
