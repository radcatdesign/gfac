/**
 * What the admin panel includes on the current monthly plan.
 * The base plan covers analytics, the class schedule and the join links. Everything else is an upgrade.
 * Set ADMIN_PLAN=full in the host settings to unlock everything, or ADMIN_UNLOCK=leads,campaigns to unlock by name.
 */
export const FEATURES = {
  overview: { label: 'Overview', group: 'Analytics', base: true },
  realtime: { label: 'Real time', group: 'Analytics', base: true },
  heatmap: { label: 'Heatmap', group: 'Analytics', base: true },
  schedule: { label: 'Class schedule', group: 'Site', base: true },
  links: { label: 'Join links', group: 'Site', base: true },
  leads: { label: 'Leads', group: 'Growth', base: false },
  campaigns: { label: 'Campaigns', group: 'Growth', base: false },
  subscribers: { label: 'Subscribers', group: 'Growth', base: false },
} as const;
export type Feature = keyof typeof FEATURES;
export const FEATURE_KEYS = Object.keys(FEATURES) as Feature[];

/** What someone gets when they unlock each upgrade. Shown on the locked screen. */
export const UPGRADES: Record<string, { title: string; body: string; points: string[] }> = {
  leads: {
    title: 'See every lead the site brings in',
    body: 'Everyone who starts a membership, asks for a free session or a 3-day pass, sends a message or applies for a job, in one list.',
    points: ['Names, phone numbers and emails, ready to call', 'Who started joining but never finished checkout', 'One-click CSV export'],
  },
  campaigns: {
    title: 'Know which ads pay for themselves',
    body: 'Make a tracked link for every ad, post, email or flyer and see what each one brought in.',
    points: ['Visitors, popup opens and leads per campaign', 'Share of visitors who became leads', 'Works with any ad platform'],
  },
  subscribers: {
    title: 'Build a list that wants to hear from you',
    body: 'Members sign up on the schedule page to hear when classes change.',
    points: ['Full subscriber list', 'CSV export with unsubscribe links built in', 'Ready for your email tool'],
  },
};
