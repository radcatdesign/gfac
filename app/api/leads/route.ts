import { getSetting, sql } from '@/lib/server/db';
import { isAdmin, unauthorized, visitorId } from '@/lib/server/auth';
import { DEFAULT_SIGNUP_LINKS, PLAN_KEYS, redirectFor, type PlanKey, type SignupLinks } from '@/lib/signup';

export const dynamic = 'force-dynamic';

const clean = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

/** The join popup posts here. The lead is saved first, then the visitor is told where to finish signing up. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const plan = clean(body.plan, 40) as PlanKey;
  const location = clean(body.location, 80);
  const config = await getSetting<SignupLinks>('signup_links', DEFAULT_SIGNUP_LINKS).catch(() => DEFAULT_SIGNUP_LINKS);
  if (!PLAN_KEYS.includes(plan) || !config.locations.some((l) => l.id === location)) {
    return Response.json({ error: 'Pick a plan and a location.' }, { status: 400 });
  }
  const redirectUrl = redirectFor(config, location, plan);
  // "company" is a hidden field people never see. Anything in it means a bot: send it on without saving.
  if (clean(body.company, 10)) return Response.json({ redirectUrl });

  const first = clean(body.firstName, 80);
  const last = clean(body.lastName, 80);
  const email = clean(body.email, 160).toLowerCase();
  if (!first || !last || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return Response.json({ error: 'Add your name and a valid email.' }, { status: 400 });
  }
  // A database problem must never stand between a visitor and the checkout: log it and send them on.
  try {
    const visitor = await visitorId();
    await sql('insert into leads (first_name, last_name, email, phone, plan, location, visitor, source) values ($1,$2,$3,$4,$5,$6,$7,$8)', [
      first, last, email, clean(body.phone, 40) || null, plan, location, visitor, clean(body.source, 120) || null,
    ]);
    await sql("insert into events (type, path, visitor, target) values ('lead', '/', $1, $2)", [visitor, `${location}:${plan}`]);
  } catch (err) {
    console.error('LEAD NOT SAVED', { plan, location, error: String(err) });
    return Response.json({ redirectUrl, saved: false });
  }
  return Response.json({ redirectUrl, saved: true });
}

/** Admin: the leads list, as JSON or a CSV download. */
export async function GET(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const rows = await sql('select id, created_at, first_name, last_name, email, phone, plan, location, source from leads order by created_at desc limit 5000');
  if (new URL(req.url).searchParams.get('format') !== 'csv') return Response.json({ leads: rows });
  const cols = ['created_at', 'first_name', 'last_name', 'email', 'phone', 'plan', 'location', 'source'];
  const cell = (v: unknown) => {
    const s = v instanceof Date ? v.toISOString() : String(v ?? '');
    // Leading = + - @ would run as a formula when the file is opened in a spreadsheet.
    return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
  };
  const csv = [cols.join(','), ...rows.map((r) => cols.map((c) => cell(r[c])).join(','))].join('\n');
  return new Response(csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="get-fit-leads.csv"' } });
}
