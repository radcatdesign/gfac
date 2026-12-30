import { loadSchedule } from '@/lib/server/schedule';
import { buildSchedulePdf } from '@/lib/server/schedulePdf';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** The current class schedule as a branded PDF. Always built from the live schedule, so it never goes stale. */
export async function GET(req: Request) {
  const { classes, notes } = await loadSchedule();
  const host = (req.headers.get('x-forwarded-host') || new URL(req.url).host).replace(/[^a-z0-9.:-]/gi, '').slice(0, 80);
  const { bytes, month } = await buildSchedulePdf({ classes, notes, host });
  const name = `get-fit-class-schedule-${month.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`;
  const inline = new URL(req.url).searchParams.get('view') === '1';
  return new Response(Buffer.from(bytes), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename="${name}"`,
      'Cache-Control': 'no-store',
    },
  });
}
