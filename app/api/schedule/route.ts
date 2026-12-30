import { setSetting, sql } from '@/lib/server/db';
import { loadSchedule } from '@/lib/server/schedule';
import { isAdmin, unauthorized } from '@/lib/server/auth';
import type { DayNote } from '@/lib/schedule';

export const dynamic = 'force-dynamic';

export async function GET() {
  return Response.json(await loadSchedule());
}

/** Admin: the builder saves the whole week and its dated notes at once. */
export async function PUT(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const body = (await req.json().catch(() => null)) as { classes?: Record<string, unknown>[]; notes?: Record<string, unknown>[] } | null;
  if (!Array.isArray(body?.classes)) return Response.json({ error: 'Send the list of classes.' }, { status: 400 });
  const text = (v: unknown, max: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
  const rows = body.classes.slice(0, 500).flatMap((c) => {
    const day = Number(c.day);
    const start = typeof c.start_time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(c.start_time) ? c.start_time : null;
    const name = text(c.name, 80);
    if (!Number.isInteger(day) || day < 0 || day > 6 || !start || !name) return [];
    return [[day, start, Math.min(240, Math.max(10, Number(c.duration) || 60)), name, text(c.instructor, 80), text(c.room, 80)]];
  });
  const notes: DayNote[] = (Array.isArray(body.notes) ? body.notes : []).slice(0, 100).flatMap((n) => {
    const date = typeof n.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(n.date) ? n.date : null;
    const note = text(n.note, 160);
    return date && note ? [{ date, note, closed: Boolean(n.closed) }] : [];
  });
  await sql('delete from schedule');
  for (const r of rows) await sql('insert into schedule (day, start_time, duration, name, instructor, room) values ($1,$2,$3,$4,$5,$6)', r);
  await setSetting('schedule_notes', notes);
  await setSetting('schedule_saved', true);
  return GET();
}
