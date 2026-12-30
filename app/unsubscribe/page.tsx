'use client';

import { useEffect, useState } from 'react';
import { site } from '@/lib/site';

/** Where the unsubscribe link in a schedule email lands. One button, then they are off the list. */
export default function Unsubscribe() {
  const [token, setToken] = useState<string | null>(null);
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  useEffect(() => setToken(new URLSearchParams(window.location.search).get('token') || ''), []);

  async function leave() {
    setState('sending');
    try {
      const res = await fetch('/api/subscribe', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token }) });
      setState(res.ok ? 'done' : 'error');
    } catch {
      setState('error');
    }
  }

  return (
    <main className="bg-ink pt-[180px] pb-[140px] text-fg max-[767px]:pt-[130px]">
      <div className="container-site flex max-w-[760px] flex-col items-start gap-6">
        <h1 className="h-display m-0 text-[clamp(40px,5vw,72px)]">Schedule emails</h1>
        {token === null ? null : state === 'done' ? (
          <p role="status" className="m-0 text-mist">Done. You won't get class schedule emails from us any more. The schedule is always on this site if you want it.</p>
        ) : !token ? (
          <p className="m-0 text-mist">This link is missing its code. Open the unsubscribe link from your email again, or call {site.phone} and we'll take you off the list.</p>
        ) : (
          <>
            <p className="m-0 text-mist">Stop the emails about class schedule changes? You can sign up again any time on the schedule page.</p>
            <button onClick={leave} disabled={state === 'sending'} className="h-[54px] border border-blue bg-blue px-8 text-xl font-medium text-on-blue transition-colors hover:bg-blue/80 disabled:opacity-60">
              {state === 'sending' ? 'One moment…' : 'Unsubscribe'}
            </button>
            {state === 'error' ? <p role="alert" className="m-0 text-red-500">That didn't go through. Try again, or call {site.phone}.</p> : null}
          </>
        )}
        <a href="/schedule" className="text-blue underline">See the class schedule</a>
      </div>
    </main>
  );
}
