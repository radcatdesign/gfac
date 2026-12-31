import { sql } from '@/lib/server/db';
import { isAdmin, unauthorized, visitorId } from '@/lib/server/auth';
import { isUnlocked, locked } from '@/lib/server/plan';
import { careerRoles, contactReasons, legacyForms, links } from '@/lib/site';

export const dynamic = 'force-dynamic';

/** Requests that need a person at the club to follow up. Each kind maps to the old form it falls back to. */
const KINDS = { 'free-session': links.ptSignup, kickstarter: links.ptSignup, trial: links.trialPage, contact: legacyForms.contact, careers: legacyForms.careers } as const;
type Kind = keyof typeof KINDS;

const clean = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const kind = clean(body.kind, 20) as Kind;
  if (!(kind in KINDS)) return Response.json({ error: 'Unknown request.' }, { status: 400 });
  // "company" is a hidden field people never see. Anything in it means a bot.
  if (clean(body.company, 10)) return Response.json({ saved: true });

  const first = clean(body.firstName, 80);
  const last = clean(body.lastName, 80);
  const email = clean(body.email, 160).toLowerCase();
  const phone = clean(body.phone, 40);
  if (!first || !last || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || phone.replace(/\D/g, '').length < 7) {
    return Response.json({ error: 'Add your name, a phone number and a valid email.' }, { status: 400 });
  }
  // What each form adds on top of name, phone and email.
  const message = clean(body.message, 2000) || clean(body.goal, 400);
  let details: Record<string, string> | null = null;
  if (kind === 'contact') {
    const reason = clean(body.reason, 60);
    if (!contactReasons.includes(reason) || !message) return Response.json({ error: 'Pick a reason and write a short message.' }, { status: 400 });
    details = { reason, member: body.member === 'yes' ? 'Current member' : body.member === 'no' ? 'Not a member' : 'Not said' };
  }
  if (kind === 'careers') {
    const role = clean(body.role, 80);
    if (!careerRoles.includes(role)) return Response.json({ error: 'Pick the role you are interested in.' }, { status: 400 });
    details = { role, location: 'Indianapolis' };
  }
  // If it cannot be saved, the visitor is sent to the club's old form for the same thing, so no request is lost.
  try {
    const visitor = await visitorId();
    const campaign = clean(body.campaign, 60).toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '') || null;
    await sql('insert into requests (kind, first_name, last_name, email, phone, goal, sms_consent, visitor, source, campaign, details) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb)', [
      kind, first, last, email, phone, message || null, body.smsConsent === 'yes' || body.smsConsent === true, visitor, clean(body.source, 120) || null, campaign, details ? JSON.stringify(details) : null,
    ]);
    await sql("insert into events (type, path, visitor, target, campaign) values ('request', '/', $1, $2, $3)", [visitor, kind, campaign]);
  } catch (err) {
    console.error('REQUEST NOT SAVED', { kind, error: String(err) });
    return Response.json({ saved: false, fallbackUrl: KINDS[kind] });
  }
  return Response.json({ saved: true });
}

/** Admin: the requests list, as JSON or a CSV download. */
export async function GET(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  if (!isUnlocked('leads')) return locked('leads');
  const rows = await sql('select id, created_at, kind, first_name, last_name, email, phone, goal, details, sms_consent, source, campaign from requests order by created_at desc limit 5000');
  if (new URL(req.url).searchParams.get('format') !== 'csv') return Response.json({ requests: rows });
  const cols = ['created_at', 'kind', 'first_name', 'last_name', 'email', 'phone', 'details', 'goal', 'sms_consent', 'source', 'campaign'];
  const cell = (v: unknown) => {
    const s = v instanceof Date ? v.toISOString() : v && typeof v === 'object' ? Object.values(v).join(' / ') : String(v ?? '');
    return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
  };
  const csv = [cols.map((c) => (c === 'goal' ? 'message_or_goal' : c)).join(','), ...rows.map((r) => cols.map((c) => cell(r[c])).join(','))].join('\n');
  return new Response(csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="get-fit-requests.csv"' } });
}
