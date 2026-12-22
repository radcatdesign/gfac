import { checkPassword, isAdmin, passwordConfigured, startSession } from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  return Response.json({ signedIn: await isAdmin(), configured: passwordConfigured() });
}

export async function POST(req: Request) {
  const { password } = (await req.json().catch(() => ({}))) as { password?: string };
  if (!passwordConfigured()) return Response.json({ error: 'No admin password is set on the server yet.' }, { status: 503 });
  // Slow every attempt a little so the form cannot be hammered.
  await new Promise((r) => setTimeout(r, 400));
  if (typeof password !== 'string' || !checkPassword(password)) return Response.json({ error: 'Wrong password.' }, { status: 401 });
  await startSession();
  return Response.json({ signedIn: true });
}
