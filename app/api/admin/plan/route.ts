import { sql } from '@/lib/server/db';
import { isAdmin, unauthorized } from '@/lib/server/auth';
import { unlockedFeatures, upgradeUrl } from '@/lib/server/plan';

export const dynamic = 'force-dynamic';

const n = (v: unknown) => Number(v ?? 0);

/** The plan this panel is on, plus how much is waiting behind each locked screen (counts only, never the records). */
export async function GET() {
  if (!(await isAdmin())) return unauthorized();
  const waiting = { leads: 0, campaigns: 0, subscribers: 0 };
  try {
    const [l, r, s, c] = await Promise.all([
      sql('select count(*) as total from leads'),
      sql('select count(*) as total from requests'),
      sql('select count(*) as total from subscribers'),
      sql('select count(distinct campaign) as total from events where campaign is not null'),
    ]);
    waiting.leads = n(l[0]?.total) + n(r[0]?.total);
    waiting.subscribers = n(s[0]?.total);
    waiting.campaigns = n(c[0]?.total);
  } catch {
    // No database yet: the plan still loads, the counts just stay at zero.
  }
  return Response.json({ unlocked: unlockedFeatures(), upgradeUrl: upgradeUrl(), waiting });
}
