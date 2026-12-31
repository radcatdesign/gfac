'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { careerRoles, contactReasons, legacyForms, site } from '@/lib/site';
import { currentCampaign } from '@/components/Tracker';

const field =
  'h-[56px] w-full border border-line bg-ink px-4 text-lg text-fg placeholder:text-mist/70 transition-colors focus:border-blue focus:outline-none';

/** Posts a form to /api/requests. If it cannot be saved here, the visitor is handed to the club's old form. */
function useRequest(kind: 'contact' | 'careers') {
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [error, setError] = useState('');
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
      if (!body.saved) return window.location.assign(body.fallbackUrl || legacyForms[kind]);
      setState('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'That did not go through.');
      setState('error');
    }
  }
  return { state, error, onSubmit };
}

function Select({ name, label, options, placeholder }: { name: string; label: string; options: string[]; placeholder: string }) {
  return (
    <label className="flex flex-col gap-2 text-sm text-mist">
      {label}
      <span className="relative block">
        <select name={name} required defaultValue="" className={`${field} cursor-pointer appearance-none pr-12`}>
          <option value="" disabled>{placeholder}</option>
          {options.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
        <ChevronDown aria-hidden className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-mist" />
      </span>
    </label>
  );
}

function Shell({ state, error, onSubmit, done, submit, children }: ReturnType<typeof useRequest> & { done: ReactNode; submit: string; children: ReactNode }) {
  if (state === 'done') {
    return (
      <div role="status" className="border-l-4 border-leaf bg-ink px-6 py-6">
        <div className="h-card mb-2 text-[28px]">Got it. Thank you.</div>
        <p className="m-0 text-lg">{done}</p>
      </div>
    );
  }
  return (
    <form onSubmit={onSubmit} className={`flex flex-col gap-4 transition-opacity ${state === 'sending' ? 'opacity-60' : ''}`}>
      {children}
      {/* Hidden from people. Bots fill it in, which is how they are spotted. */}
      <input name="company" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-0 w-0 opacity-0" />
      <button type="submit" disabled={state === 'sending'} className="btn-type mt-1 inline-flex h-[60px] w-full items-center justify-center border border-blue bg-blue text-xl text-on-blue transition-colors hover:bg-blue/80 disabled:cursor-wait">
        {state === 'sending' ? 'Sending…' : submit}
      </button>
      {state === 'error' ? <p role="alert" className="m-0 text-base text-red-500">{error} Try again, or call {site.phone}.</p> : null}
    </form>
  );
}

const People = () => (
  <>
    <div className="grid grid-cols-2 gap-4 max-[479px]:grid-cols-1">
      <input name="firstName" aria-label="First name" autoComplete="given-name" required placeholder="First name" className={field} />
      <input name="lastName" aria-label="Last name" autoComplete="family-name" required placeholder="Last name" className={field} />
    </div>
    <div className="grid grid-cols-2 gap-4 max-[479px]:grid-cols-1">
      <input name="email" type="email" aria-label="Email" autoComplete="email" required placeholder="Email" className={field} />
      <input name="phone" type="tel" aria-label="Phone" autoComplete="tel" required placeholder="Phone" className={field} />
    </div>
  </>
);

export function ContactForm() {
  const req = useRequest('contact');
  return (
    <Shell {...req} submit="Send message" done={<>We read every message and will get back to you as quickly as we can. Need us now? Call {site.phone}.</>}>
      <fieldset className="m-0 flex flex-wrap items-center gap-x-6 gap-y-2 border-0 p-0">
        <legend className="mb-2 p-0 text-sm text-mist">Are you a current member?</legend>
        {[['yes', 'Yes'], ['no', 'No']].map(([value, label]) => (
          <label key={value} className="flex cursor-pointer items-center gap-2 text-lg">
            <input type="radio" name="member" value={value} required className="h-5 w-5 accent-blue" />
            {label}
          </label>
        ))}
      </fieldset>
      <People />
      <Select name="reason" label="What is this about?" options={contactReasons} placeholder="Choose a reason" />
      <textarea name="message" aria-label="Message" required maxLength={2000} rows={5} placeholder="Your message" className={`${field} h-auto resize-y py-3`} />
      <label className="flex items-start gap-3 text-sm leading-[1.45] text-mist">
        <input type="checkbox" name="smsConsent" value="yes" className="mt-[3px] h-4 w-4 shrink-0 accent-blue" />
        <span>I agree to receive text messages from Get Fit Athletic Club. Message and data rates may apply. Message frequency varies. Text STOP to opt out, HELP for help.</span>
      </label>
    </Shell>
  );
}

export function CareersForm() {
  const req = useRequest('careers');
  return (
    <Shell {...req} submit="Send my application" done={<>A manager will be in touch about next steps. Questions in the meantime? Call {site.phone}.</>}>
      <Select name="role" label="Which role?" options={careerRoles} placeholder="Choose a role" />
      <People />
      <textarea name="message" aria-label="About you (optional)" maxLength={2000} rows={4} placeholder="A line or two about you (optional)" className={`${field} h-auto resize-y py-3`} />
    </Shell>
  );
}
