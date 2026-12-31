'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ChevronDown, X } from 'lucide-react';
import { PLAN_LABELS, type PlanKey } from '@/lib/signup';
import { track, currentCampaign } from '@/components/Tracker';

/** Open the popup from anywhere: openJoin('premier'). */
export function openJoin(plan: PlanKey) {
  window.dispatchEvent(new CustomEvent('gf-join', { detail: { plan } }));
}

const field =
  'h-[54px] w-full border border-line bg-ink px-4 text-lg text-fg placeholder:text-mist/70 transition-colors focus:border-leaf focus:outline-none';

/**
 * The step between "pick a plan" and the club's checkout: choose a location, leave a name and email,
 * then get sent to the right purchase link. The club keeps the lead even if the checkout is never finished.
 */
export function JoinModal() {
  const [plan, setPlan] = useState<PlanKey | null>(null);
  const [locations, setLocations] = useState<{ id: string; name: string }[]>([]);
  const [state, setState] = useState<'idle' | 'sending' | 'error'>('idle');
  const [error, setError] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const onJoin = (e: Event) => {
      const next = (e as CustomEvent).detail.plan as PlanKey;
      setPlan(next);
      setState('idle');
      setError('');
      track('popup_open', next);
      dialog.current?.showModal();
      fetch('/api/signup-links')
        .then((r) => r.json())
        .then((d) => setLocations(d.locations || []))
        .catch(() => setLocations([{ id: 'indianapolis', name: 'Indianapolis' }]));
    };
    window.addEventListener('gf-join', onJoin);
    return () => window.removeEventListener('gf-join', onJoin);
  }, []);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState('sending');
    try {
      const data = Object.fromEntries(new FormData(e.currentTarget).entries());
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, plan, campaign: currentCampaign(), source: document.referrer ? new URL(document.referrer).hostname : '' }),
      });
      const body = await res.json();
      if (!res.ok || !body.redirectUrl) throw new Error(body.error || 'Something went wrong.');
      track('redirect', String(plan));
      window.setTimeout(() => window.location.assign(body.redirectUrl), 150);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
      setState('error');
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="join-title"
      onClick={(e) => e.target === dialog.current && dialog.current?.close()}
      className="m-auto w-[min(560px,calc(100vw-24px))] border border-line bg-elev p-0 text-fg backdrop:bg-[#050b12]/75 backdrop:backdrop-blur-sm open:animate-[priceIn_0.35s_cubic-bezier(0.22,1,0.36,1)]"
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-5 p-10 max-[479px]:p-6">
        <div className="flex items-start justify-between gap-6">
          <div>
            <p className="m-0 mb-2 text-sm uppercase tracking-[0.14em] text-leaf">{plan ? PLAN_LABELS[plan] : ''}</p>
            <h2 id="join-title" className="h-card m-0 text-[32px]">One step from day one</h2>
          </div>
          <button type="button" onClick={() => dialog.current?.close()} aria-label="Close" className="flex h-10 w-10 shrink-0 items-center justify-center text-mist hover:text-fg">
            <X aria-hidden className="h-6 w-6" />
          </button>
        </div>
        <p className="m-0 text-base text-mist">Pick your club and tell us who you are. Then you finish your membership on our secure checkout.</p>

        <label className="flex flex-col gap-2 text-sm text-mist">
          Which location?
          <span className="relative block">
            <select name="location" required defaultValue={locations.length === 1 ? locations[0].id : ''} key={locations.map((l) => l.id).join()} className={`${field} cursor-pointer appearance-none pr-12`}>
            {locations.length !== 1 ? <option value="" disabled>Choose your club</option> : null}
            {locations.map((l) => (
              <option key={l.id} value={l.id}>{l.name}</option>
            ))}
            </select>
            <ChevronDown aria-hidden className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-mist" />
          </span>
        </label>
        <div className="grid grid-cols-2 gap-4 max-[479px]:grid-cols-1">
          <input name="firstName" aria-label="First name" autoComplete="given-name" required placeholder="First name" className={field} />
          <input name="lastName" aria-label="Last name" autoComplete="family-name" required placeholder="Last name" className={field} />
        </div>
        <input name="email" type="email" aria-label="Email" autoComplete="email" required placeholder="Email" className={field} />
        <input name="company" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-0 w-0 opacity-0" />

        <button type="submit" disabled={state === 'sending'} className="btn-type mt-1 inline-flex h-[58px] w-full items-center justify-center border border-green bg-green text-xl font-medium text-on-green transition-colors duration-[400ms] hover:brightness-90 disabled:cursor-wait disabled:opacity-70">
          {state === 'sending' ? 'Taking you to checkout…' : 'Continue to checkout'}
        </button>
        {state === 'error' ? <p role="alert" className="m-0 text-base text-red-500">{error}</p> : null}
        <p className="m-0 text-xs leading-[1.5] text-mist">
          We save your name and email so the club can follow up if you do not finish signing up. See our{' '}
          <a href="https://getfitathleticclub.com/privacy-policy/" className="underline">privacy policy</a>.
        </p>
      </form>
    </dialog>
  );
}
