import 'server-only';
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage, type RGB } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { CLASS_TYPES, DAYS, clock, typeFor, type ClassRow, type DayNote, type Level } from '@/lib/schedule';
import { site } from '@/lib/site';
import { OSWALD_BOLD_BASE64 } from '@/lib/server/oswaldFont';

/** The class schedule as a print-ready PDF in the club's colours and type: the week on page 1, the class guide on page 2. */

const hex = (h: string): RGB => rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);
const NAVY = hex('#0a2439');
const BLUE = hex('#3452ff');
const GREEN = hex('#68c500');
const INK = hex('#0a1a2b');
const MIST = hex('#4b5f76');
const PALE = hex('#f3f6fa');
const RULE = hex('#d5dde8');
const WHITE = rgb(1, 1, 1);
const SOFT = hex('#aebccb');
// Level colours dark enough to read on white. The bright brand green stays on the navy header only.
const LEVEL: Record<Level, RGB> = {
  Gentle: hex('#3d7a00'),
  Moderate: hex('#b45309'),
  Strength: BLUE,
  Intense: hex('#dc2626'),
  'Mind & Body': hex('#7c3aed'),
};

const W = 792; // US Letter, landscape
const H = 612;
const M = 36;
const TZ = 'America/Indiana/Indianapolis';

/** The built-in PDF text font only knows Western European characters. Anything else is dropped so a stray emoji cannot break the file. */
const plain = (s: string) =>
  s
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[^\x20-\x7E\u00A0-\u00FF]/g, '')
    .trim();

function wrap(text: string, font: PDFFont, size: number, width: number) {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (line && font.widthOfTextAtSize(next, size) > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** Letter-spaced text, drawn a character at a time. Returns the width it took. */
function spaced(page: PDFPage, text: string, x: number, y: number, size: number, font: PDFFont, color: RGB, tracking: number, opacity = 1) {
  let cx = x;
  for (const ch of text) {
    page.drawText(ch, { x: cx, y, size, font, color, opacity });
    cx += font.widthOfTextAtSize(ch, size) + tracking;
  }
  return cx - tracking - x;
}
const spacedWidth = (text: string, size: number, font: PDFFont, tracking: number) => font.widthOfTextAtSize(text, size) + tracking * Math.max(0, text.length - 1);

export async function buildSchedulePdf({ classes, notes, now = new Date() }: { classes: ClassRow[]; notes: DayNote[]; now?: Date }) {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const display = await doc.embedFont(Buffer.from(OSWALD_BOLD_BASE64, 'base64'));
  const body = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const month = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: TZ }).format(now);
  doc.setTitle(`${site.name} class schedule, ${month}`);
  doc.setAuthor(site.name);
  doc.setSubject('Weekly group fitness class schedule');
  const bandH = 92;

  /** The navy band across the top of every page: wordmark left, page title right. */
  const header = (page: PDFPage, title: string, sub: string) => {
    page.drawRectangle({ x: 0, y: H - bandH, width: W, height: bandH, color: NAVY });
    page.drawRectangle({ x: 0, y: H - bandH - 4, width: W, height: 4, color: BLUE });
    page.drawRectangle({ x: 0, y: H - bandH - 4, width: 132, height: 4, color: GREEN });
    let x = M;
    const markY = H - 60;
    for (const [text, color] of [['GET', WHITE], ['/', GREEN], ['FIT', WHITE]] as const) {
      page.drawText(text, { x, y: markY, size: 36, font: display, color });
      x += display.widthOfTextAtSize(text, 36) - 0.5;
    }
    page.drawRectangle({ x: x + 11, y: markY - 2, width: 0.6, height: 28, color: WHITE, opacity: 0.35 });
    spaced(page, 'ATHLETIC', x + 22, markY + 14, 7.5, bold, WHITE, 1.6, 0.8);
    spaced(page, 'CLUB', x + 22, markY + 3, 7.5, bold, WHITE, 1.6, 0.8);
    page.drawText(title, { x: W - M - display.widthOfTextAtSize(title, 30), y: H - 52, size: 30, font: display, color: WHITE });
    spaced(page, sub, W - M - spacedWidth(sub, 9, bold, 1.8), H - 70, 9, bold, GREEN, 1.8);
  };
  const footTop = 50;
  /** Club name, address and phone along the bottom of every page. */
  const footer = (page: PDFPage, right: string) => {
    page.drawRectangle({ x: M, y: footTop, width: W - 2 * M, height: 0.75, color: RULE });
    page.drawText(plain(`${site.name}  ·  ${site.address.street} ${site.address.cityLine}  ·  ${site.phone}`), { x: M, y: footTop - 16, size: 8, font: bold, color: NAVY });
    page.drawText(plain(right), { x: W - M - body.widthOfTextAtSize(plain(right), 8), y: footTop - 16, size: 8, font: body, color: MIST });
  };

  const page = doc.addPage([W, H]);
  header(page, 'CLASS SCHEDULE', month.toUpperCase());

  // What goes at the bottom decides how tall the grid can be.
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(now); // YYYY-MM-DD
  const until = new Date(now.getTime() + 45 * 86400000).toISOString().slice(0, 10);
  const upcoming = notes.filter((n) => n.date >= today && n.date <= until).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3);
  const legendY = 64;
  const notesH = upcoming.length ? 14 + upcoming.length * 12 : 0;
  const gridBottom = legendY + 18 + (notesH ? notesH + 10 : 0);

  // Grid: one column for each day that has classes
  const days = DAYS.map((name, i) => ({ name, rows: classes.filter((c) => c.day === i).sort((a, b) => a.start_time.localeCompare(b.start_time)) }));
  const active = days.filter((d) => d.rows.length);
  const quiet = days.filter((d) => !d.rows.length).map((d) => d.name);
  const gridTop = H - bandH - 4 - 20;
  const gap = 8;
  const cols = Math.max(1, active.length);
  const colW = Math.min(240, (W - 2 * M - gap * (cols - 1)) / cols);
  const headH = 26;
  const room = gridTop - headH - gridBottom;

  // Shrink the cards a step at a time until the busiest day fits on the page.
  type Card = { row: ClassRow; lines: string[]; nameSize: number; h: number; level?: Level; who: string };
  let s = 1.2;
  let layout: Card[][] = [];
  for (; s >= 0.5; s -= 0.04) {
    const inner = colW - 3 - 16 * s;
    layout = active.map((d) =>
      d.rows.map((row) => {
        const name = row.name.toUpperCase();
        let nameSize = 11 * s;
        const widest = Math.max(...name.split(/\s+/).map((w) => display.widthOfTextAtSize(w, nameSize)));
        if (widest > inner) nameSize *= inner / widest;
        const lines = wrap(name, display, nameSize, inner);
        const who = plain([row.instructor ? `with ${row.instructor}` : '', row.room || '', row.duration !== 60 ? `${row.duration} min` : ''].filter(Boolean).join('  ·  '));
        const h = 7 * s + 9 * s + 5 * s + lines.length * nameSize * 1.16 + (who ? 10 * s : 0) + 6 * s;
        return { row, lines, nameSize, h, level: typeFor(row.name)?.level, who };
      }),
    );
    const tallest = Math.max(0, ...layout.map((col) => col.reduce((sum, c) => sum + c.h, 0) + 5 * s * Math.max(0, col.length - 1)));
    if (tallest <= room) break;
  }

  const gridW = colW * cols + gap * (cols - 1);
  const left = (W - gridW) / 2;
  active.forEach((d, i) => {
    const cx = left + i * (colW + gap);
    page.drawText(d.name.toUpperCase(), { x: cx, y: gridTop - 14, size: 13, font: display, color: NAVY });
    const count = `${d.rows.length} ${d.rows.length === 1 ? 'class' : 'classes'}`;
    page.drawText(count, { x: cx + colW - body.widthOfTextAtSize(count, 7), y: gridTop - 13, size: 7, font: body, color: MIST });
    page.drawRectangle({ x: cx, y: gridTop - 21, width: colW, height: 1.5, color: NAVY });
    let y = gridTop - headH;
    for (const card of layout[i]) {
      const tone = card.level ? LEVEL[card.level] : SOFT;
      page.drawRectangle({ x: cx, y: y - card.h, width: colW, height: card.h, color: PALE });
      page.drawRectangle({ x: cx, y: y - card.h, width: 3, height: card.h, color: tone });
      const tx = cx + 3 + 8 * s;
      let ty = y - 7 * s - 7 * s;
      const start = clock(card.row.start_time);
      page.drawText(start, { x: tx, y: ty, size: 9 * s, font: bold, color: INK });
      page.drawText(` to ${clock(card.row.start_time, card.row.duration)}`, { x: tx + bold.widthOfTextAtSize(start, 9 * s), y: ty, size: 7 * s, font: body, color: MIST });
      ty -= 5 * s;
      for (const line of card.lines) {
        ty -= card.nameSize * 1.16;
        page.drawText(line, { x: tx, y: ty + card.nameSize * 0.2, size: card.nameSize, font: display, color: NAVY });
      }
      if (card.who) page.drawText(card.who, { x: tx, y: ty - 8.5 * s, size: 7.5 * s, font: body, color: MIST });
      y -= card.h + 5 * s;
    }
  });
  if (!active.length) page.drawText('The schedule is being updated.', { x: M, y: gridTop - 30, size: 14, font: body, color: MIST });

  // Dated notes: closures and one-off changes
  if (upcoming.length) {
    const top = legendY + 18 + notesH;
    page.drawRectangle({ x: M, y: top - notesH, width: W - 2 * M, height: notesH, color: hex('#e8edff') });
    page.drawRectangle({ x: M, y: top - notesH, width: 3, height: notesH, color: BLUE });
    upcoming.forEach((n, i) => {
      const date = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${n.date}T12:00:00Z`));
      const label = `${date}${n.closed ? ': Closed.' : ':'}`;
      const y = top - 16 - i * 12;
      page.drawText(label, { x: M + 12, y, size: 8.5, font: bold, color: NAVY });
      page.drawText(plain(n.note).slice(0, 150), { x: M + 12 + bold.widthOfTextAtSize(label, 8.5) + 5, y, size: 8.5, font: body, color: INK });
    });
  }

  // Legend
  let lx = M;
  const used = (Object.keys(LEVEL) as Level[]).filter((l) => layout.some((col) => col.some((c) => c.level === l)));
  for (const l of used) {
    page.drawRectangle({ x: lx, y: legendY, width: 7, height: 7, color: LEVEL[l] });
    const label = l.toUpperCase();
    lx += 11 + spaced(page, label, lx + 11, legendY + 0.8, 6.5, bold, MIST, 0.6) + 14;
  }
  const aside = plain([quiet.length ? `No classes on ${quiet.join(' or ')}.` : '', 'Every class is unlimited with Premier.'].filter(Boolean).join('  '));
  page.drawText(aside, { x: W - M - body.widthOfTextAtSize(aside, 8), y: legendY + 0.5, size: 8, font: body, color: MIST });

  footer(page, 'Class descriptions on the next page.');

  // Page 2: the class guide. Every class the club describes, with its intensity and what to expect.
  const guide = doc.addPage([W, H]);
  header(guide, 'FIND YOUR CLASS', 'ALL FITNESS LEVELS WELCOME');
  const perRow = 5;
  const gGap = 10;
  const rowsN = Math.ceil(CLASS_TYPES.length / perRow);
  const gTop = H - bandH - 4 - 22;
  const cardW = (W - 2 * M - gGap * (perRow - 1)) / perRow;
  const cardH = Math.min(150, (gTop - (footTop + 18) - gGap * (rowsN - 1)) / rowsN);
  CLASS_TYPES.forEach((type, i) => {
    const cx = M + (i % perRow) * (cardW + gGap);
    const top = gTop - Math.floor(i / perRow) * (cardH + gGap);
    const tone = LEVEL[type.level];
    guide.drawRectangle({ x: cx, y: top - cardH, width: cardW, height: cardH, color: PALE });
    guide.drawRectangle({ x: cx, y: top - 3, width: cardW, height: 3, color: tone });
    const tx = cx + 12;
    spaced(guide, type.level.toUpperCase(), tx, top - 22, 6.5, bold, tone, 0.8);
    let nameSize = 15;
    const nameW = display.widthOfTextAtSize(type.name.toUpperCase(), nameSize);
    if (nameW > cardW - 24) nameSize *= (cardW - 24) / nameW;
    guide.drawText(type.name.toUpperCase(), { x: tx, y: top - 44, size: nameSize, font: display, color: NAVY });
    wrap(plain(type.body), body, 8.6, cardW - 24).forEach((line, n) => guide.drawText(line, { x: tx, y: top - 61 - n * 11.6, size: 8.6, font: body, color: INK }));
  });
  footer(guide, 'Every class is unlimited with Premier.');

  return { bytes: await doc.save(), month };
}
