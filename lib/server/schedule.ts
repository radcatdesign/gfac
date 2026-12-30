import 'server-only';
import { getSetting, sql } from '@/lib/server/db';
import { DEFAULT_NOTES, DEFAULT_WEEK, type ClassRow, type DayNote } from '@/lib/schedule';

/** The saved schedule, or the built-in one when nothing has been saved yet or the database is unreachable. */
export async function loadSchedule(): Promise<{ classes: ClassRow[]; notes: DayNote[]; saved: boolean }> {
  try {
    const saved = await getSetting<boolean>('schedule_saved', false);
    if (!saved) return { classes: DEFAULT_WEEK, notes: DEFAULT_NOTES, saved: false };
    const rows = await sql('select day, start_time, duration, name, instructor, room from schedule order by day, start_time, name');
    return { classes: rows as unknown as ClassRow[], notes: await getSetting<DayNote[]>('schedule_notes', []), saved: true };
  } catch {
    return { classes: DEFAULT_WEEK, notes: DEFAULT_NOTES, saved: false };
  }
}
