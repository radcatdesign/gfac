/** Small pieces every admin tab uses. */
export type Item = { name: string; value: number };

export const input = 'h-10 w-full border border-line bg-ink px-3 text-base text-fg focus:border-blue focus:outline-none';
export const btn = 'inline-flex h-10 items-center justify-center border border-blue bg-blue px-5 text-base font-medium text-on-blue transition-colors hover:bg-blue/80 disabled:opacity-60';
export const ghost = 'inline-flex h-10 items-center justify-center border border-line px-4 text-base text-fg transition-colors hover:border-blue';
export const card = 'bg-elev p-6';

export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: { 'Content-Type': 'application/json' } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || `Request failed (${res.status})`);
  return body as T;
}
