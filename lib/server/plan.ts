import 'server-only';
import { FEATURES, FEATURE_KEYS, type Feature } from '@/lib/plan';

/** The features this deployment's plan includes. Decided on the server, so a locked screen cannot be opened from the browser. */
export function unlockedFeatures(): Feature[] {
  if ((process.env.ADMIN_PLAN || '').toLowerCase() === 'full') return FEATURE_KEYS;
  const extra = (process.env.ADMIN_UNLOCK || '').toLowerCase().split(',').map((s) => s.trim());
  return FEATURE_KEYS.filter((f) => FEATURES[f].base || extra.includes(f));
}

export const isUnlocked = (feature: Feature) => unlockedFeatures().includes(feature);

export const locked = (feature: Feature) => Response.json({ error: `${FEATURES[feature].label} is not part of your current plan.`, locked: feature }, { status: 402 });

/** Where the "Upgrade my plan" button goes: a payment link or a mailto. Only http(s) and mailto are allowed. */
export function upgradeUrl() {
  const url = process.env.UPGRADE_URL || '';
  return /^(https:\/\/|mailto:)/i.test(url) ? url : '';
}
