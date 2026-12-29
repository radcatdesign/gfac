/** Membership plans a visitor can pick, and the shape of the signup-link settings the admin panel edits. */
export const PLAN_KEYS = ['basic', 'premier', 'basic-yearly', 'premier-yearly'] as const;
export type PlanKey = (typeof PLAN_KEYS)[number];

export const PLAN_LABELS: Record<PlanKey, string> = {
  basic: 'Basic, monthly',
  premier: 'Premier, monthly',
  'basic-yearly': 'Basic, 18 months',
  'premier-yearly': 'Premier, 18 months',
};

export type SignupLocation = { id: string; name: string; links: Partial<Record<PlanKey, string>> };
export type SignupLinks = { defaultUrl: string; locations: SignupLocation[] };

const ABC = 'https://onlinejoin.abcfitness.com/signup/plan?club=06202&planId=';

/**
 * The club's ABC purchase links, as supplied on 2026-12-29. These are the built-in defaults, so the popup
 * works before anything is saved in the admin panel. Links saved under Admin > Signup links take over.
 *
 * Note: the Premier monthly link supplied (d15acd9a...) is not the one the old WordPress site used
 * (ae455930...). Confirm with the club which plan it sells.
 */
export const DEFAULT_SIGNUP_LINKS: SignupLinks = {
  // Same default the WordPress "Sign-Up Location Redirects" screen used.
  defaultUrl: 'https://getfitathleticclubindy.com/secure-checkout/',
  locations: [
    {
      id: 'indianapolis',
      name: 'Indianapolis',
      links: {
        basic: `${ABC}7254fa1875f34dcbad9c0ebb13d31eb5`,
        premier: `${ABC}d15acd9a775240049355806bacb9b2bd`,
        'basic-yearly': `${ABC}ba77b749cf114d6592229a72becf6b05`,
        'premier-yearly': `${ABC}868637e8e5cf4c039eb979cca6bc1cc4`,
      },
    },
  ],
};

export const isHttpUrl = (value: unknown): value is string => typeof value === 'string' && /^https:\/\/[^\s]+$/i.test(value);

export function redirectFor(config: SignupLinks, locationId: string, plan: PlanKey) {
  const location = config.locations.find((l) => l.id === locationId);
  const url = location?.links[plan];
  return isHttpUrl(url) ? url : config.defaultUrl;
}
