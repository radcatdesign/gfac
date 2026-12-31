'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Check, X } from 'lucide-react';
import { links, site } from '@/lib/site';
import { currentCampaign } from '@/components/Tracker';

type Kind = 'free-session' | 'kickstarter';

const COPY: Record<Kind, { eyebrow: string; title: string; body: string; points: string[]; submit: string; done: string }> = {
  'free-session': {
    eyebrow: 'Smart Start · Free with your membership',
    title: 'Claim your free session',
    body: 'One hour with a coach. Tell us where to reach you and we will call to book it.',
    points: ['Your goal, on paper', 'A plan built for you'],
    submit: 'Claim my free session',
    done: 'A coach will call you to book your Smart Start session.',
  },
  kickstarter: {
    eyebrow: 'Kickstarter · $199',
    title: 'Start the Kickstarter',
    body: 'Six sessions with a coach to build momentum. Leave your details and we will call to set up session one. You pay at the club, not here.',
    points: ['Six sessions total', 'Game plan set in session one'],
    submit: 'Start the Kickstarter',
    done: 'A coach will call you to set up your first Kickstarter session.',
  },
};

const field =
  'h-[54px] w-full border border-line bg-ink px-4 text-lg text-fg placeholder:text-mist/70 transition-colors focus:border-leaf focus:outline-none';

/**
 * The personal training form, sliding in from the right. Any link or button marked data-training="free-session"
 * or data-training="kickstarter" opens it. Without JavaScript those links still reach the club's old form.
 */
export function TrainingDrawer() {
  const [kind, setKind] = useState<Kind>('free-session');
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [error, setError] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>('[data-training]');
      if (!el || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      setKind(el.dataset.training === 'kickstarter' ? 'kickstarter' : 'free-session');
      setState('idle');
      setError('');
      dialog.current?.showModal();
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState('sending');
    setError('');
    try {
      const data = Object.fromEntries(new FormData(e.currentTarget).entries());
      const res = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, kind, campaign: currentCampaign(), source: document.referrer ? new URL(document.referrer).hostname : '' }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || 'That did not go through.');
      // Not saved on our side: hand over to the club's existing form so the request still gets made.
      if (!body.saved) return window.location.assign(body.fallbackUrl || links.ptSignup);
      setState('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'That did not go through.');
      setState('error');
    }
  }

  const copy = COPY[kind];
  return (
    <dialog
      ref={dialog}
      aria-labelledby="training-title"
      onClick={(e) => e.target === dialog.current && dialog.current?.close()}
      className="fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-dvh w-[min(520px,100vw)] max-w-none overflow-y-auto border-0 border-l border-line bg-elev p-0 text-fg backdrop:bg-[#050b12]/70 backdrop:backdrop-blur-sm open:animate-[drawerIn_0.45s_cubic-bezier(0.22,1,0.36,1)]"
    >
      <div className="flex min-h-full flex-col gap-7 p-10 max-[479px]:p-6">
        <div className="flex items-start justify-between gap-6">
          <div>
            <p className="m-0 mb-3 text-sm uppercase tracking-[0.14em] text-leaf">{copy.eyebrow}</p>
            <h2 id="training-title" className="h-card m-0 text-[34px] leading-[1.1]">{copy.title}</h2>
          </div>
          <button type="button" onClick={() => dialog.current?.close()} aria-label="Close" className="flex h-11 w-11 shrink-0 items-center justify-center border border-line text-fg hover:border-blue">
            <X aria-hidden className="h-6 w-6" />
          </button>
        </div>

        {state === 'done' ? (
          <div role="status" className="flex flex-col items-start gap-5 border-l-4 border-leaf bg-ink px-6 py-6">
            <div className="h-card text-[28px]">You are on the list.</div>
            <p className="m-0 text-lg">{copy.done} Want to talk sooner? Call <a href={site.phoneHref} className="text-fg underline">{site.phone}</a>.</p>
            <button type="button" onClick={() => dialog.current?.close()} className="btn-type h-12 border border-blue px-6 text-lg text-fg hover:bg-blue/20">Back to the site</button>
          </div>
        ) : (
          <>
            <p className="m-0 text-lg text-mist">{copy.body}</p>
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {copy.points.map((point) => (
                <li key={point} className="flex items-center gap-3 text-base"><Check aria-hidden className="h-5 w-5 shrink-0 text-leaf" />{point}</li>
              ))}
            </ul>
            <form key={kind} onSubmit={onSubmit} className={`flex flex-col gap-4 transition-opacity ${state === 'sending' ? 'opacity-60' : ''}`}>
              <div className="grid grid-cols-2 gap-4 max-[479px]:grid-cols-1">
                <input name="firstName" aria-label="First name" autoComplete="given-name" required placeholder="First name" className={field} />
                <input name="lastName" aria-label="Last name" autoComplete="family-name" required placeholder="Last name" className={field} />
              </div>
              <input name="phone" type="tel" aria-label="Phone" autoComplete="tel" required placeholder="Phone" className={field} />
              <input name="email" type="email" aria-label="Email" autoComplete="email" required placeholder="Email" className={field} />
              <textarea name="goal" aria-label="Your goal (optional)" maxLength={400} rows={3} placeholder="What do you want to hit this year? (optional)" className={`${field} h-auto resize-none py-3`} />
              <input name="company" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-0 w-0 opacity-0" />
              <button type="submit" disabled={state === 'sending'} className="btn-type mt-1 inline-flex h-[58px] w-full items-center justify-center border border-green bg-green text-xl font-medium text-on-green transition-[filter] duration-[400ms] hover:brightness-90 disabled:cursor-wait">
                {state === 'sending' ? 'Sending…' : copy.submit}
              </button>
              {state === 'error' ? <p role="alert" className="m-0 text-base text-red-500">{error} Try again, or call {site.phone}.</p> : null}
              <p className="m-0 text-xs leading-[1.5] text-mist">
                We use your details to contact you about your session. See our <a href={links.privacy} className="underline">privacy policy</a>.
              </p>
            </form>
          </>
        )}
      </div>
    </dialog>
  );
}
