import { randomUUID } from 'node:crypto';
import { sql } from '@/lib/server/db';
import { isAdmin, unauthorized } from '@/lib/server/auth';
import { isUnlocked, locked } from '@/lib/server/plan';

export const dynamic = 'force-dynamic';

const clean = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

/** The schedule page posts here: one email address that wants to hear when the class schedule changes. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  // "company" is a hidden field people never see. Anything in it means a bot.
  if (clean(body.company, 10)) return Response.json({ ok: true });
  const email = clean(body.email, 160).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return Response.json({ error: 'Enter a valid email address.' }, { status: 400 });
  try {
    // Signing up twice is fine and looks the same from outside, so the form never reveals who is on the list.
    await sql('insert into subscribers (email, first_name, token, source) values ($1,$2,$3,$4) on conflict (email) do nothing', [
      email, clean(body.firstName, 80) || null, randomUUID(), clean(body.source, 60) || 'schedule',
    ]);
  } catch (err) {
    console.error('SUBSCRIBER NOT SAVED', String(err));
    return Response.json({ error: 'We could not save that just now. Please try again in a minute.' }, { status: 503 });
  }
  return Response.json({ ok: true });
}

/** Admin: the subscriber list, as JSON or a CSV download. */
export async function GET(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  if (!isUnlocked('subscribers')) return locked('subscribers');
  const rows = await sql('select id, created_at, email, first_name, source, token from subscribers order by created_at desc limit 20000');
  if (new URL(req.url).searchParams.get('format') !== 'csv') return Response.json({ subscribers: rows.map(({ token: _token, ...r }) => r) });
  const origin = new URL(req.url).origin;
  const cell = (v: unknown) => {
    const s = v instanceof Date ? v.toISOString() : String(v ?? '');
    return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
  };
  // Each row carries that person's own unsubscribe link, ready to merge into whatever sends the email.
  const lines = rows.map((r) => [r.created_at, r.email, r.first_name, r.source, `${origin}/unsubscribe?token=${r.token}`].map(cell).join(','));
  const csv = ['subscribed_at,email,first_name,source,unsubscribe_link', ...lines].join('\n');
  return new Response(csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="get-fit-schedule-subscribers.csv"' } });
}

/** Remove someone: by their own unsubscribe token, or by id from the admin panel. */
export async function DELETE(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const token = clean(body.token, 60);
  if (token) {
    await sql('delete from subscribers where token = $1', [token]);
    return Response.json({ ok: true });
  }
  if (!(await isAdmin())) return unauthorized();
  if (!isUnlocked('subscribers')) return locked('subscribers');
  await sql('delete from subscribers where id = $1', [Number(body.id) || 0]);
  return Response.json({ ok: true });
}
