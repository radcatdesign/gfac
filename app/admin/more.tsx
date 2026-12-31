'use client';

import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { api, btn, card, ghost, input, type Item } from './shared';

function List({ items, empty }: { items: Item[]; empty: string }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  if (!items.length) return <p className="m-0 text-sm text-mist">{empty}</p>;
  return (
    <ul className="m-0 flex list-none flex-col gap-2 p-0">
      {items.map((i) => (
        <li key={i.name} className="relative flex items-center justify-between gap-4 px-3 py-2 text-sm">
          <span className="absolute inset-y-0 left-0 bg-blue/15" style={{ width: `${(i.value / max) * 100}%` }} />
          <span className="relative truncate">{i.name}</span>
          <span className="relative font-medium">{i.value.toLocaleString()}</span>
        </li>
      ))}
    </ul>
  );
}

/* ---------- Real time ---------- */

type Live = {
  at: string;
  active: number;
  today: { visitors: number; views: number; leads: number };
  minutes: { ago: number; views: number; visitors: number }[];
  pages: Item[];
  sources: Item[];
  devices: Item[];
  feed: { ts: string; type: string; path: string; device: string | null; target: string | null; referrer: string | null; campaign: string | null; who: string }[];
};

const WHAT: Record<string, (e: Live['feed'][number]) => ReactNode> = {
  pageview: (e) => <>Opened <b className="font-medium">{e.path}</b>{e.campaign ? ` from campaign ${e.campaign}` : e.referrer ? ` from ${e.referrer}` : ''}</>,
  click: (e) => <>Clicked <b className="font-medium">{e.target}</b></>,
  popup_open: (e) => <>Opened the join popup{e.target ? ` (${e.target})` : ''}</>,
  lead: (e) => <span className="text-leaf">Left their details{e.target ? ` (${e.target})` : ''}</span>,
  request: (e) => <span className="text-leaf">{e.target === 'contact' ? 'Sent a contact message' : e.target === 'careers' ? 'Applied for a job' : `Asked for ${e.target === 'trial' ? 'a 3-day pass' : e.target === 'kickstarter' ? 'the Kickstarter' : 'a free training session'}`}</span>,
  redirect: () => <span className="text-leaf">Went on to checkout</span>,
  subscribe: () => <>Subscribed to schedule emails</>,
};

export function Realtime() {
  const [live, setLive] = useState<Live | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let stop = false;
    const load = () => {
      if (document.hidden) return;
      api<Live>('/api/admin/realtime')
        .then((d) => { if (!stop) { setLive(d); setError(''); } })
        .catch(() => { if (!stop) setError('Could not reach the server. Trying again.'); });
    };
    load();
    const timer = window.setInterval(load, 5000);
    document.addEventListener('visibilitychange', load);
    return () => { stop = true; window.clearInterval(timer); document.removeEventListener('visibilitychange', load); };
  }, []);
  if (!live) return <p className="text-mist">{error || 'Loading…'}</p>;
  const max = Math.max(1, ...live.minutes.map((m) => m.views));
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3 text-sm text-mist">
        <span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-leaf opacity-60" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-leaf" /></span>
        Live. Refreshes every 5 seconds. Last update {new Date(live.at).toLocaleTimeString()}.
        {error ? <span className="text-red-500">{error}</span> : null}
      </div>
      <div className="grid grid-cols-4 gap-4 max-[991px]:grid-cols-2">
        <div className={`${card} border-l-4 border-leaf`}>
          <div className="text-sm text-mist">On the site now</div>
          <div className="h-display mt-2 text-[56px]">{live.active.toLocaleString()}</div>
          <div className="text-xs text-mist">Active in the last 5 minutes</div>
        </div>
        {[['Visitors today', live.today.visitors], ['Page views today', live.today.views], ['Leads today', live.today.leads]].map(([label, value]) => (
          <div key={label} className={card}>
            <div className="text-sm text-mist">{label}</div>
            <div className="h-display mt-2 text-[44px]">{Number(value).toLocaleString()}</div>
          </div>
        ))}
      </div>
      <div className={card}>
        <h2 className="h-card m-0 mb-5 text-xl">Page views, last 30 minutes</h2>
        <div className="flex h-32 items-end gap-1">
          {live.minutes.map((m) => (
            <div key={m.ago} title={`${m.ago === 0 ? 'This minute' : `${m.ago} min ago`}: ${m.views} views, ${m.visitors} visitors`} className="flex-1 bg-blue" style={{ height: `${m.views ? Math.max(6, (m.views / max) * 100) : 1.5}%`, opacity: m.views ? 1 : 0.3 }} />
          ))}
        </div>
        <div className="mt-2 flex justify-between text-xs text-mist"><span>30 min ago</span><span>Now</span></div>
      </div>
      <div className="grid grid-cols-3 gap-4 max-[991px]:grid-cols-1">
        <div className={card}><h2 className="h-card m-0 mb-4 text-xl">Pages open now</h2><List items={live.pages} empty="Nobody is on the site right now." /></div>
        <div className={card}><h2 className="h-card m-0 mb-4 text-xl">Where they came from</h2><List items={live.sources} empty="No arrivals in the last 30 minutes." /></div>
        <div className={card}><h2 className="h-card m-0 mb-4 text-xl">Devices now</h2><List items={live.devices} empty="Nobody is on the site right now." /></div>
      </div>
      <div className={card}>
        <h2 className="h-card m-0 mb-4 text-xl">Latest activity</h2>
        {live.feed.length ? (
          <ul className="m-0 flex list-none flex-col p-0">
            {live.feed.map((e, i) => (
              <li key={`${e.ts}-${i}`} className="grid grid-cols-[90px_80px_1fr_80px] items-center gap-3 border-b border-line/60 py-2 text-sm max-[767px]:grid-cols-[80px_1fr]">
                <span className="text-mist">{new Date(e.ts).toLocaleTimeString()}</span>
                <span className="font-mono text-xs text-mist max-[767px]:hidden" title="The same code means the same visitor today. It is not tied to a person.">{e.who}</span>
                <span className="truncate">{(WHAT[e.type] || (() => e.type))(e)}</span>
                <span className="text-right text-mist capitalize max-[767px]:hidden">{e.device || ''}</span>
              </li>
            ))}
          </ul>
        ) : <p className="m-0 text-sm text-mist">Nothing recorded yet.</p>}
      </div>
    </div>
  );
}

/* ---------- Campaigns ---------- */

type Campaign = { id: number | null; name: string; slug: string; source: string | null; medium: string | null; path: string; notes: string | null; visitors: number; views: number; popups: number; checkouts: number; leads: number; rate: number };

/** The tracked link for a campaign. The tags go before any #section so the page still jumps to it. */
function linkFor(c: Pick<Campaign, 'slug' | 'source' | 'medium' | 'path'>) {
  const [path, hash] = (c.path || '/').split('#');
  const q = new URLSearchParams();
  if (c.source) q.set('utm_source', c.source);
  if (c.medium) q.set('utm_medium', c.medium);
  q.set('utm_campaign', c.slug);
  return `${window.location.origin}${path || '/'}?${q}${hash ? `#${hash}` : ''}`;
}

export function Campaigns() {
  const [days, setDays] = useState(30);
  const [list, setList] = useState<Campaign[] | null>(null);
  const [note, setNote] = useState('');
  const [copied, setCopied] = useState('');
  const load = useCallback(() => {
    api<{ campaigns: Campaign[] }>(`/api/admin/campaigns?days=${days}`).then((d) => setList(d.campaigns)).catch(() => setList([]));
  }, [days]);
  useEffect(load, [load]);

  async function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setNote('');
    try {
      await api('/api/admin/campaigns', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(form))) });
      form.reset();
      load();
      setNote('Campaign created. Copy its link from the table and use it in the ad, post or email.');
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'Could not create the campaign.');
    }
  }
  async function copy(c: Campaign) {
    try {
      await navigator.clipboard.writeText(linkFor(c));
      setCopied(c.slug);
      window.setTimeout(() => setCopied(''), 2000);
    } catch {
      setNote(`Copy this link: ${linkFor(c)}`);
    }
  }
  async function remove(c: Campaign) {
    await api(`/api/admin/campaigns?id=${c.id}`, { method: 'DELETE' }).catch(() => {});
    load();
  }

  if (!list) return <p className="text-mist">Loading…</p>;
  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={create} className={card}>
        <h2 className="h-card m-0 mb-2 text-xl">New campaign</h2>
        <p className="m-0 mb-5 max-w-[760px] text-sm text-mist">Make one link for each ad, post, email or flyer. Everyone who arrives through it is counted below, from the first visit to a lead.</p>
        <datalist id="c-sources">{['facebook', 'instagram', 'google', 'email', 'text', 'flyer', 'partner'].map((v) => <option key={v} value={v} />)}</datalist>
        <datalist id="c-mediums">{['paid-social', 'social', 'search-ad', 'email', 'sms', 'print', 'referral'].map((v) => <option key={v} value={v} />)}</datalist>
        <div className="grid grid-cols-[2fr_1fr_1fr_1fr_auto] items-end gap-3 max-[991px]:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm text-mist">Name<input name="name" required maxLength={80} placeholder="New Year $1 enrollment" className={input} /></label>
          <label className="flex flex-col gap-1 text-sm text-mist">Where it runs<input name="source" list="c-sources" maxLength={40} placeholder="facebook" className={input} /></label>
          <label className="flex flex-col gap-1 text-sm text-mist">Type<input name="medium" list="c-mediums" maxLength={40} placeholder="paid-social" className={input} /></label>
          <label className="flex flex-col gap-1 text-sm text-mist">Sends people to
            <select name="path" className={input} defaultValue="/">
              <option value="/">Home page</option>
              <option value="/#pricing">Pricing</option>
              <option value="/#trial">Free 3-day pass</option>
              <option value="/#classes">Classes</option>
              <option value="/schedule">Class schedule</option>
            </select>
          </label>
          <button type="submit" className={btn}>Create link</button>
        </div>
        {note ? <p role="status" className="m-0 mt-4 break-all text-sm text-mist">{note}</p> : null}
      </form>

      <div className={card}>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="h-card m-0 text-xl">Results</h2>
          <div className="flex gap-2">{[7, 30, 90].map((d) => <button key={d} onClick={() => setDays(d)} className={d === days ? btn : ghost}>Last {d} days</button>)}</div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse text-left text-sm">
            <thead><tr className="border-b border-line text-mist">{['Campaign', 'Visitors', 'Opened join popup', 'Leads', 'Went to checkout', 'Visitors who became leads', ''].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr></thead>
            <tbody>
              {list.map((c) => (
                <tr key={c.slug} className="border-b border-line/60 align-top">
                  <td className="px-3 py-3">
                    <div className="font-medium">{c.name}</div>
                    <div className="text-xs text-mist">{[c.source, c.medium, c.path !== '/' ? c.path : null].filter(Boolean).join(' · ') || (c.id ? 'Home page' : 'Tag seen in a link that was not created here')}</div>
                  </td>
                  <td className="px-3 py-3">{c.visitors.toLocaleString()}</td>
                  <td className="px-3 py-3">{c.popups.toLocaleString()}</td>
                  <td className="px-3 py-3 font-medium">{c.leads.toLocaleString()}</td>
                  <td className="px-3 py-3">{c.checkouts.toLocaleString()}</td>
                  <td className="px-3 py-3">{c.rate}%</td>
                  <td className="px-3 py-3 text-right whitespace-nowrap">
                    <button onClick={() => copy(c)} className={`${ghost} h-8 px-3 text-sm`}>{copied === c.slug ? 'Copied' : 'Copy link'}</button>
                    {c.id ? <button onClick={() => remove(c)} aria-label={`Remove ${c.name}`} title="Remove from this list. Recorded visits and leads are kept." className={`${ghost} ml-2 h-8 px-3 text-sm`}>×</button> : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!list.length ? <p className="m-0 py-6 text-sm text-mist">No campaigns yet. Create the first one above.</p> : null}
        </div>
      </div>
    </div>
  );
}

/* ---------- Requests: free session, Kickstarter, 3-day pass ---------- */

type Req = { id: number; created_at: string; kind: string; first_name: string; last_name: string; email: string; phone: string | null; goal: string | null; details: Record<string, string> | null; sms_consent: boolean; campaign: string | null };
const KIND: Record<string, string> = { 'free-session': 'Free training session', kickstarter: 'Kickstarter', trial: '3-day pass', contact: 'Contact form', careers: 'Job application' };

export function Requests() {
  const [rows, setRows] = useState<Req[] | null>(null);
  useEffect(() => {
    api<{ requests: Req[] }>('/api/requests').then((d) => setRows(d.requests)).catch(() => setRows([]));
  }, []);
  if (!rows) return <p className="text-mist">Loading…</p>;
  return (
    <div className={card}>
      <div className="mb-5 flex items-center justify-between gap-4">
        <h2 className="h-card m-0 text-xl">{rows.length.toLocaleString()} {rows.length === 1 ? 'request' : 'requests'} to follow up</h2>
        <a href="/api/requests?format=csv" className={ghost}>Download CSV</a>
      </div>
      <p className="m-0 mb-5 max-w-[760px] text-sm text-mist">Everything people sent through the site's forms: free training sessions, Kickstarter sign-ups, 3-day passes, contact messages and job applications. Each one is waiting on a reply from the club.</p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] border-collapse text-left text-sm">
          <thead><tr className="border-b border-line text-mist">{['When', 'Type', 'Name', 'Phone', 'Email', 'Details', 'OK to text', 'Campaign'].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-line/60 align-top">
                <td className="px-3 py-2 whitespace-nowrap">{new Date(r.created_at).toLocaleString()}</td>
                <td className="px-3 py-2 font-medium whitespace-nowrap">{KIND[r.kind] || r.kind}</td>
                <td className="px-3 py-2">{r.first_name} {r.last_name}</td>
                <td className="px-3 py-2 whitespace-nowrap">{r.phone ? <a href={`tel:${r.phone.replace(/[^+\d]/g, '')}`} className="text-blue underline">{r.phone}</a> : ''}</td>
                <td className="px-3 py-2"><a href={`mailto:${r.email}`} className="text-blue underline">{r.email}</a></td>
                <td className="max-w-[340px] px-3 py-2">
                  {r.details ? <div className="text-mist">{Object.values(r.details).join(' · ')}</div> : null}
                  {r.goal ? <div className="whitespace-pre-wrap">{r.goal}</div> : null}
                </td>
                <td className="px-3 py-2">{r.sms_consent ? 'Yes' : 'No'}</td>
                <td className="px-3 py-2">{r.campaign || ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length ? <p className="m-0 py-6 text-sm text-mist">No requests yet.</p> : null}
      </div>
    </div>
  );
}

/* ---------- Subscribers ---------- */

type Subscriber = { id: number; created_at: string; email: string; first_name: string | null; source: string | null };

export function Subscribers() {
  const [subs, setSubs] = useState<Subscriber[] | null>(null);
  const load = useCallback(() => {
    api<{ subscribers: Subscriber[] }>('/api/subscribe').then((d) => setSubs(d.subscribers)).catch(() => setSubs([]));
  }, []);
  useEffect(load, [load]);
  if (!subs) return <p className="text-mist">Loading…</p>;
  return (
    <div className={card}>
      <div className="mb-5 flex items-center justify-between gap-4">
        <h2 className="h-card m-0 text-xl">{subs.length.toLocaleString()} schedule {subs.length === 1 ? 'subscriber' : 'subscribers'}</h2>
        <a href="/api/subscribe?format=csv" className={ghost}>Download CSV</a>
      </div>
      <p className="m-0 mb-5 max-w-[760px] text-sm text-mist">People who asked to be emailed when the class schedule changes. Emails are not sent from here yet: download the CSV and send from your email tool. Each row includes that person's own unsubscribe link.</p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] border-collapse text-left text-sm">
          <thead><tr className="border-b border-line text-mist">{['Subscribed', 'Email', 'Signed up on', ''].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {subs.map((s) => (
              <tr key={s.id} className="border-b border-line/60">
                <td className="px-3 py-2 whitespace-nowrap">{new Date(s.created_at).toLocaleString()}</td>
                <td className="px-3 py-2">{s.email}</td>
                <td className="px-3 py-2 capitalize">{s.source || 'schedule'} page</td>
                <td className="px-3 py-2 text-right"><button onClick={() => api('/api/subscribe', { method: 'DELETE', body: JSON.stringify({ id: s.id }) }).then(load)} className={`${ghost} h-8 px-3 text-sm`}>Remove</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!subs.length ? <p className="m-0 py-6 text-sm text-mist">No subscribers yet.</p> : null}
      </div>
    </div>
  );
}
