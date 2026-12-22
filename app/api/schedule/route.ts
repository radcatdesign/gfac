import { sql } from '@/lib/server/db';
import { isAdmin, unauthorized } from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const rows = await sql('select id, day, start_time, duration, name, instructor, room, location from schedule order by day, start_time, name');
  return Response.json({ classes: rows });
}

/** Admin: the builder saves the whole week at once. */
export async function PUT(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const body = (await req.json().catch(() => null)) as { classes?: Record<string, unknown>[] } | null;
  if (!Array.isArray(body?.classes)) return Response.json({ error: 'Send the list of classes.' }, { status: 400 });
  const rows = body.classes.slice(0, 500).flatMap((c) => {
    const day = Number(c.day);
    const start = typeof c.start_time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(c.start_time) ? c.start_time : null;
    const name = typeof c.name === 'string' ? c.name.trim().slice(0, 80) : '';
    if (!Number.isInteger(day) || day < 0 || day > 6 || !start || !name) return [];
    const text = (v: unknown, max: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
    return [[day, start, Math.min(240, Math.max(10, Number(c.duration) || 60)), name, text(c.instructor, 80), text(c.room, 80), text(c.location, 80) || 'indianapolis']];
  });
  await sql('delete from schedule');
  for (const r of rows) await sql('insert into schedule (day, start_time, duration, name, instructor, room, location) values ($1,$2,$3,$4,$5,$6,$7)', r);
  return GET();
}
