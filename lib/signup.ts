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

const LEGACY = 'https://getfitathleticclub.com/join-now/?dc=';

/**
 * Until the real ABC links are pasted into the admin panel, each plan falls back to the club's existing
 * join pages, which already hand off to ABC. Nobody hits a dead end.
 */
export const DEFAULT_SIGNUP_LINKS: SignupLinks = {
  defaultUrl: 'https://getfitathleticclub.com/indianapolis-2',
  locations: [
    {
      id: 'indianapolis',
      name: 'Indianapolis',
      links: {
        basic: `${LEGACY}indianapolis-basic`,
        premier: `${LEGACY}indianapolis-premier`,
        'basic-yearly': `${LEGACY}indianapolis-basic-yearly`,
        'premier-yearly': `${LEGACY}indianapolis-premier-yearly`,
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
