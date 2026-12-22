import { getSetting, setSetting } from '@/lib/server/db';
import { isAdmin, unauthorized } from '@/lib/server/auth';
import { DEFAULT_SIGNUP_LINKS, PLAN_KEYS, isHttpUrl, type SignupLinks } from '@/lib/signup';

export const dynamic = 'force-dynamic';

/** Public: just the location names for the popup. Admin: the full link table. */
export async function GET() {
  // If the database is unreachable the popup still gets its locations, so signups never stall.
  const config = await getSetting<SignupLinks>('signup_links', DEFAULT_SIGNUP_LINKS).catch(() => DEFAULT_SIGNUP_LINKS);
  if (await isAdmin()) return Response.json(config);
  return Response.json({ locations: config.locations.map(({ id, name }) => ({ id, name })) });
}

export async function PUT(req: Request) {
  if (!(await isAdmin())) return unauthorized();
  const body = (await req.json().catch(() => null)) as SignupLinks | null;
  if (!body || !Array.isArray(body.locations) || !isHttpUrl(body.defaultUrl)) {
    return Response.json({ error: 'Send a default link and at least one location. Links must start with https://' }, { status: 400 });
  }
  const locations = body.locations
    .filter((l) => typeof l?.name === 'string' && l.name.trim())
    .slice(0, 50)
    .map((l) => ({
      id: l.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      name: l.name.trim().slice(0, 80),
      links: Object.fromEntries(PLAN_KEYS.filter((k) => isHttpUrl(l.links?.[k])).map((k) => [k, l.links[k]])),
    }));
  if (!locations.length) return Response.json({ error: 'Add at least one location.' }, { status: 400 });
  const config: SignupLinks = { defaultUrl: body.defaultUrl, locations };
  await setSetting('signup_links', config);
  return Response.json(config);
}
