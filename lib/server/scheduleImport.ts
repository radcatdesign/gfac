import 'server-only';
import { getDocumentProxy } from 'unpdf';
import { CLASS_TYPES, DAYS, clock, type ClassRow, type DayNote } from '@/lib/schedule';

/**
 * Reads the club's monthly class calendar PDF (a Sunday to Saturday grid exported from Google Docs)
 * and turns it into the weekly timetable plus dated notes the site uses.
 * Nothing is saved here: the admin sees the result in the editor and decides.
 */

type Item = { s: string; x: number; y: number; w: number; page: number };
type Entry = { start: string; duration: number; name: string; instructor: string | null };
export type ImportResult = { month: string; weeks: number; classes: ClassRow[]; notes: DayNote[]; warnings: string[] };

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const TIME = /^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\s*[-\u2013\u2014]\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\s*(.*)$/i;
const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const pad = (n: number) => String(n).padStart(2, '0');
const median = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];

/** Names the club abbreviates on its calendar, written the way the site shows them. */
const ALIASES: Record<string, string> = { ssclassic: 'SilverSneakers® Classic', silversneakersclassic: 'SilverSneakers® Classic', silversneakers: 'SilverSneakers®', silversneaker: 'SilverSneakers®', cardiodance: 'Cardio Dance' };

function parseEntry(text: string, known: { names: Map<string, string>; people: Set<string> }): Entry | null {
  const m = text.replace(/\s+/g, ' ').trim().match(TIME);
  if (!m) return null;
  let [h1, h2] = [Number(m[1]), Number(m[4])];
  const [m1, m2] = [Number(m[2] || 0), Number(m[5] || 0)];
  if (h1 < 1 || h1 > 12 || h2 < 1 || h2 > 12 || m1 > 59 || m2 > 59) return null;
  const mer1 = m[3]?.toLowerCase();
  const mer2 = (m[6] || m[3])?.toLowerCase();
  // No AM/PM written: a gym's 8 to 11 is morning, 12 to 7 is afternoon or evening.
  const guess = (h: number) => (h >= 8 && h <= 11 ? 'am' : 'pm');
  const to24 = (h: number, mer: string) => (h % 12) + (mer === 'pm' ? 12 : 0);
  const end = to24(h2, mer2 || guess(h2)) * 60 + m2;
  let start = to24(h1, mer1 || mer2 || guess(h1)) * 60 + m1;
  if (start >= end) start = to24(h1, (mer1 || mer2 || guess(h1)) === 'pm' ? 'am' : 'pm') * 60 + m1;
  if (start >= end) return null;
  let rest = m[7].replace(/\(\s+/g, '(').replace(/\s+\)/g, ')').replace(/&(?=\S)/g, '& ').replace(/(?<=\S)&/g, ' &').replace(/\/\s+/g, '/').replace(/(?<=\S)\(/g, ' (').trim();
  let instructor: string | null = null;
  const paren = rest.match(/\(([^)]*)\)?\s*$/);
  if (paren) {
    instructor = paren[1].trim() || null;
    rest = rest.slice(0, paren.index).trim();
  } else {
    // "Glutes & Abs China": the last word is the instructor when it is a name already seen as one.
    const words = rest.split(' ');
    if (words.length > 1 && known.people.has(words[words.length - 1].toLowerCase())) instructor = words.pop() as string;
    rest = words.join(' ');
  }
  if (!rest) return null;
  const name = known.names.get(key(rest)) || ALIASES[key(rest)] || rest.replace(/\b([a-z])/g, (c) => c.toUpperCase());
  return { start: `${pad(Math.floor(start / 60))}:${pad(start % 60)}`, duration: Math.min(240, Math.max(10, end - start)), name, instructor };
}

export async function readSchedulePdf(bytes: Uint8Array, current: ClassRow[], now = new Date()): Promise<ImportResult> {
  const pdf = await getDocumentProxy(bytes);
  const items: Item[] = [];
  for (let n = 1; n <= Math.min(pdf.numPages, 6); n++) {
    const page = await pdf.getPage(n);
    const height = page.getViewport({ scale: 1 }).height;
    const content = await page.getTextContent();
    for (const i of content.items as { str: string; transform: number[]; width: number }[]) {
      if (i.str?.trim()) items.push({ s: i.str.trim(), x: i.transform[4], y: height - i.transform[5], w: i.width, page: n });
    }
  }
  if (!items.length) throw new Error('This PDF has no text in it. If it is a scan or a photo, the classes cannot be read from it.');

  // Weekday headings give the column order.
  const heads = items.filter((i) => WEEKDAYS.includes(i.s.toLowerCase())).slice(0, 7).map((i) => ({ day: WEEKDAYS.indexOf(i.s.toLowerCase()), center: i.x + i.w / 2 }));
  if (heads.length < 5) throw new Error('Could not find the weekday headings (Sunday to Saturday). Is this the monthly class calendar?');
  heads.sort((a, b) => a.center - b.center);
  const colWidth = median(heads.slice(1).map((h, i) => h.center - heads[i].center));
  const dayAt = (x: number) => heads.reduce((best, h) => (Math.abs(h.center - x) < Math.abs(best.center - x) ? h : best)).day;

  // Where each column's text starts: the left edge shared by its time lines.
  const lefts: number[] = [];
  for (const i of items.filter((i) => TIME.test(i.s)).sort((a, b) => a.x - b.x)) if (!lefts.length || i.x - lefts[lefts.length - 1] > colWidth * 0.5) lefts.push(i.x);
  const columns = lefts.map((left) => ({ left, day: dayAt(left + colWidth / 2) }));
  const columnOf = (i: Item) => {
    const col = [...columns].reverse().find((c) => i.x >= c.left - 4);
    return col ? col.day : dayAt(i.x + i.w / 2);
  };

  // Walk the calendar in reading order. A row of day numbers starts a new week.
  const ordered = [...items].sort((a, b) => a.page - b.page || a.y - b.y || a.x - b.x);
  const isDateRow = (i: Item) => /^\d{1,2}$/.test(i.s) && ordered.filter((o) => o.page === i.page && Math.abs(o.y - i.y) < 3 && /^\d{1,2}$/.test(o.s)).length >= 4;
  type Cell = { dayNumber: number | null; lines: Item[] };
  const weeks: Cell[][] = [];
  const headerY = Math.min(...items.filter((i) => WEEKDAYS.includes(i.s.toLowerCase())).map((i) => i.y));
  let lastRowKey = '';
  for (const i of ordered) {
    if (i.page === 1 && i.y <= headerY + 3) continue; // title and headings
    if (isDateRow(i)) {
      const rowKey = `${i.page}:${Math.round(i.y / 4)}`;
      if (rowKey !== lastRowKey) weeks.push(Array.from({ length: 7 }, () => ({ dayNumber: null, lines: [] })));
      lastRowKey = rowKey;
      weeks[weeks.length - 1][dayAt(i.x + i.w / 2)].dayNumber = Number(i.s);
      continue;
    }
    if (weeks.length) weeks[weeks.length - 1][columnOf(i)].lines.push(i);
  }
  if (!weeks.length) throw new Error('Could not find the rows of dates on the calendar.');

  // Month and year: the month is in the title, the year is the one where the 1st lands on the weekday shown.
  const title = items.find((i) => MONTHS.some((m) => i.s.toLowerCase().includes(m)))?.s.toLowerCase() || '';
  let month = MONTHS.findIndex((m) => title.includes(m));
  const firstWeek = weeks.findIndex((w) => w.some((c) => c.dayNumber === 1));
  const firstDay = firstWeek >= 0 ? weeks[firstWeek].findIndex((c) => c.dayNumber === 1) : -1;
  if (month < 0) month = now.getMonth();
  let year = now.getFullYear();
  if (firstDay >= 0) {
    const fits = [0, 1, -1, 2].map((d) => now.getFullYear() + d).filter((y) => new Date(Date.UTC(y, month, 1)).getUTCDay() === firstDay);
    // Prefer the year that puts the calendar closest to today.
    if (fits.length) year = fits.sort((a, b) => Math.abs(Date.UTC(a, month, 15) - now.getTime()) - Math.abs(Date.UTC(b, month, 15) - now.getTime()))[0];
  }
  const dateOf = (week: number, day: number) => {
    if (firstDay < 0) return null;
    const d = new Date(Date.UTC(year, month, 1 + (week - firstWeek) * 7 + (day - firstDay)));
    return d.toISOString().slice(0, 10);
  };

  // Each cell: stitch wrapped lines back into one entry per class.
  const known = { names: new Map<string, string>(), people: new Set<string>() };
  for (const c of current) {
    known.names.set(key(c.name), c.name);
    if (c.instructor) known.people.add(c.instructor.toLowerCase());
  }
  for (const t of CLASS_TYPES) if (!known.names.has(key(t.name))) known.names.set(key(t.name), t.name);
  for (const i of items) for (const m of i.s.matchAll(/\(([A-Za-z.' -]{2,})\)/g)) known.people.add(m[1].trim().toLowerCase());

  const warnings: string[] = [];
  const perDay: { entries: Entry[]; text: string; date: string | null }[][] = weeks.map((week, w) =>
    week.map((cell, day) => {
      const raw: string[] = [];
      for (const line of cell.lines.sort((a, b) => a.y - b.y || a.x - b.x)) {
        if (TIME.test(line.s) || !raw.length) raw.push(line.s);
        else raw[raw.length - 1] += ` ${line.s}`;
      }
      const entries: Entry[] = [];
      const other: string[] = [];
      for (const r of raw) {
        const e = parseEntry(r, known);
        if (e) entries.push(e);
        else if (TIME.test(r)) warnings.push(`Could not read "${r.slice(0, 60)}" on ${WEEKDAYS[day][0].toUpperCase()}${WEEKDAYS[day].slice(1)}.`);
        else other.push(r);
      }
      return { entries, text: other.join(' ').replace(/\s+/g, ' ').trim(), date: cell.dayNumber === null ? null : dateOf(w, day) };
    }),
  );

  // The weekly timetable: a class counts when it shows up in at least half of that weekday's weeks.
  const classes: ClassRow[] = [];
  const notes: DayNote[] = [];
  const nice = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  for (let day = 0; day < 7; day++) {
    const cells = perDay.map((w) => w[day]).filter((c) => c.date !== null || c.entries.length);
    const running = cells.filter((c) => c.entries.length);
    if (!running.length) continue;
    type Hit = { entry: Entry; count: number; people: Map<string, number>; dates: string[] };
    const seen = new Map<string, Hit>();
    for (const c of running) {
      for (const e of c.entries) {
        const k = `${e.start}|${key(e.name)}`;
        const hit: Hit = seen.get(k) || { entry: e, count: 0, people: new Map(), dates: [] };
        hit.count++;
        if (e.instructor) hit.people.set(e.instructor, (hit.people.get(e.instructor) || 0) + 1);
        if (c.date) hit.dates.push(c.date);
        seen.set(k, hit);
      }
    }
    const ourDay = (day + 6) % 7; // the site counts Monday as 0
    for (const hit of [...seen.values()].sort((a, b) => a.entry.start.localeCompare(b.entry.start))) {
      const instructor = [...hit.people.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || null;
      if (hit.count * 2 >= running.length) {
        classes.push({ day: ourDay, start_time: hit.entry.start, duration: hit.entry.duration, name: hit.entry.name, instructor, room: null });
        if (hit.count < running.length) warnings.push(`${DAYS[ourDay]} ${hit.entry.name} at ${clock(hit.entry.start)} is on ${hit.count} of ${running.length} weeks. It was added as a weekly class.`);
      } else {
        warnings.push(`${DAYS[ourDay]} ${hit.entry.name} at ${clock(hit.entry.start)} only appears on ${hit.dates.map(nice).join(', ') || 'one week'}. It was left out of the weekly schedule.`);
      }
    }
    // A dated cell with no classes on a day that normally has them is a closure.
    for (const c of cells) if (c.date && !c.entries.length) notes.push({ date: c.date, note: c.text ? `${c.text}${/[.!?]$/.test(c.text) ? '' : '.'} No classes today.` : 'No classes today.', closed: true });
  }
  if (!classes.length) throw new Error('No classes could be read from this PDF.');
  notes.sort((a, b) => a.date.localeCompare(b.date));
  const label = `${MONTHS[month][0].toUpperCase()}${MONTHS[month].slice(1)} ${year}`;
  return { month: label, weeks: weeks.length, classes, notes, warnings: [...new Set(warnings)].slice(0, 20) };
}
