'use client';

import { useState, type FormEvent } from 'react';
import { currentCampaign, track } from '@/components/Tracker';

/** Email signup for class schedule changes. Says so honestly if the address could not be saved. */
export function ScheduleSubscribe() {
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle');
  const [error, setError] = useState('');

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setState('sending');
    try {
      const res = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...Object.fromEntries(new FormData(e.currentTarget)), source: currentCampaign() || 'schedule' }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || 'We could not save that just now. Please try again in a minute.');
      track('subscribe');
      setState('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'We could not save that just now. Please try again in a minute.');
      setState('idle');
    }
  }

  return (
    <section data-theme="dark" aria-labelledby="alerts-title" className="grid grid-cols-[1fr_minmax(0,520px)] items-center gap-10 bg-navy p-12 text-fg max-[991px]:grid-cols-1 max-[991px]:gap-8 max-[767px]:p-7">
      <div className="flex flex-col gap-3">
        <h2 id="alerts-title" className="h-section m-0 text-[clamp(28px,3vw,44px)]">
          New schedule? <span className="text-leaf">Hear it first.</span>
        </h2>
        <p className="m-0 max-w-[520px] text-mist">Classes move, new ones start. Leave your email and we'll tell you when the schedule changes.</p>
      </div>
      {state === 'done' ? (
        <p role="status" className="m-0 border-l-4 border-leaf bg-ink/60 px-5 py-4 text-lg">You're on the list. We'll email you when the schedule changes.</p>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-3">
          <div className="flex gap-3 max-[479px]:flex-col">
            <label className="flex-1">
              <span className="sr-only">Email address</span>
              <input name="email" type="email" required autoComplete="email" placeholder="you@email.com" className="h-[54px] w-full border border-line bg-ink px-4 text-lg text-fg placeholder:text-mist/70 focus:border-blue focus:outline-none" />
            </label>
            {/* Hidden from people. Bots fill it in, which is how they are spotted. */}
            <input name="company" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-0 w-0 opacity-0" />
            <button type="submit" disabled={state === 'sending'} className="h-[54px] shrink-0 border border-blue bg-blue px-7 text-lg font-medium text-on-blue transition-colors hover:bg-blue/80 disabled:opacity-60">
              {state === 'sending' ? 'Saving…' : 'Email me updates'}
            </button>
          </div>
          {error ? <p role="alert" className="m-0 text-base text-red-400">{error}</p> : <p className="m-0 text-sm text-mist">Schedule updates only. Unsubscribe any time.</p>}
        </form>
      )}
    </section>
  );
}
