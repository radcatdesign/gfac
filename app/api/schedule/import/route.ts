import { isAdmin, unauthorized } from '@/lib/server/auth';
import { loadSchedule } from '@/lib/server/schedule';
import { readSchedulePdf } from '@/lib/server/scheduleImport';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const MAX = 4 * 1024 * 1024; // the host caps uploads at about 4.5 MB

/** Admin: read a monthly calendar PDF and return what it says. Nothing is saved until the admin presses Save. */
export async function POST(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  if (Number(req.headers.get('content-length') || 0) > MAX) return Response.json({ error: 'That file is over 4 MB. Export the calendar again as a smaller PDF.' }, { status: 413 });
  const bytes = new Uint8Array(await req.arrayBuffer());
  if (bytes.length > MAX) return Response.json({ error: 'That file is over 4 MB. Export the calendar again as a smaller PDF.' }, { status: 413 });
  if (new TextDecoder().decode(bytes.slice(0, 5)) !== '%PDF-') return Response.json({ error: 'That is not a PDF file.' }, { status: 400 });
  try {
    const { classes } = await loadSchedule();
    return Response.json(await readSchedulePdf(bytes, classes));
  } catch (err) {
    return Response.json({ error: err instanceof Error ? err.message : 'That PDF could not be read.' }, { status: 422 });
  }
}
