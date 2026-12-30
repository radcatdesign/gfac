'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { PLAN_KEYS, PLAN_LABELS, type SignupLinks } from '@/lib/signup';
import { CLASS_TYPES, DEFAULT_WEEK, type ClassRow, type DayNote } from '@/lib/schedule';

type Item = { name: string; value: number };
type Stats = { days: number; visitors: number; views: number; leads: number; avgScroll: number; daily: { day: string; views: number; visitors: number }[]; referrers: Item[]; devices: Item[]; pages: Item[]; targets: Item[]; funnel: Item[] };
type Lead = { id: number; created_at: string; first_name: string; last_name: string; email: string; plan: string; location: string; source: string | null };

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const CLASS_NAMES = [...new Set([...DEFAULT_WEEK.map((c) => c.name), ...CLASS_TYPES.map((t) => t.name)])].sort();
const TABS = ['Overview', 'Leads', 'Heatmap', 'Schedule', 'Signup links'] as const;
const input = 'h-10 w-full border border-line bg-ink px-3 text-base text-fg focus:border-blue focus:outline-none';
const btn = 'inline-flex h-10 items-center justify-center border border-blue bg-blue px-5 text-base font-medium text-on-blue transition-colors hover:bg-blue/80 disabled:opacity-60';
const ghost = 'inline-flex h-10 items-center justify-center border border-line px-4 text-base text-fg transition-colors hover:border-blue';
const card = 'bg-elev p-6';

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: { 'Content-Type': 'application/json' } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || `Request failed (${res.status})`);
  return body as T;
}

function Bars({ items, unit = '' }: { items: Item[]; unit?: string }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  if (!items.length) return <p className="m-0 text-sm text-mist">No data yet.</p>;
  return (
    <ul className="m-0 flex list-none flex-col gap-2 p-0">
      {items.map((i) => (
        <li key={i.name} className="relative flex items-center justify-between gap-4 px-3 py-2 text-sm">
          <span className="absolute inset-y-0 left-0 bg-blue/15" style={{ width: `${(i.value / max) * 100}%` }} />
          <span className="relative truncate">{i.name}</span>
          <span className="relative tabular-nums">{i.value.toLocaleString()}{unit}</span>
        </li>
      ))}
    </ul>
  );
}

function Overview() {
  const [days, setDays] = useState(30);
  const [s, setS] = useState<Stats | null>(null);
  useEffect(() => {
    api<Stats>(`/api/admin/stats?days=${days}`).then(setS).catch(() => setS(null));
  }, [days]);
  if (!s) return <p className="text-mist">Loading…</p>;
  const max = Math.max(1, ...s.daily.map((d) => d.views));
  const top = s.funnel[0]?.value || 0;
  return (
    <div className="flex flex-col gap-6">
      <div className="flex gap-2">
        {[7, 30, 90].map((d) => (
          <button key={d} onClick={() => setDays(d)} className={d === days ? btn : ghost}>Last {d} days</button>
        ))}
      </div>
      <div className="grid grid-cols-4 gap-4 max-[991px]:grid-cols-2">
        {[['Visitors', s.visitors], ['Page views', s.views], ['Leads', s.leads], ['Avg scroll depth', `${s.avgScroll}%`]].map(([label, value]) => (
          <div key={label} className={card}>
            <div className="text-sm text-mist">{label}</div>
            <div className="h-display mt-2 text-[44px]">{typeof value === 'number' ? value.toLocaleString() : value}</div>
          </div>
        ))}
      </div>
      <div className={card}>
        <h2 className="h-card m-0 mb-5 text-xl">Traffic by day</h2>
        {s.daily.length ? (
          <div className="flex h-44 items-end gap-1">
            {s.daily.map((d) => (
              <div key={d.day} title={`${d.day}: ${d.views} views, ${d.visitors} visitors`} className="relative flex-1 bg-blue/25" style={{ height: `${Math.max(3, (d.views / max) * 100)}%` }}>
                <div className="absolute inset-x-0 bottom-0 bg-blue" style={{ height: `${(d.visitors / Math.max(1, d.views)) * 100}%` }} />
              </div>
            ))}
          </div>
        ) : <p className="m-0 text-sm text-mist">No visits recorded yet.</p>}
        <p className="m-0 mt-3 text-xs text-mist">Solid: visitors. Light: page views. Hover a bar for the day.</p>
      </div>
      <div className={card}>
        <h2 className="h-card m-0 mb-5 text-xl">Signup funnel</h2>
        <ol className="m-0 grid list-none grid-cols-4 gap-4 p-0 max-[767px]:grid-cols-2">
          {s.funnel.map((f, i) => (
            <li key={f.name} className="border-t-2 border-leaf pt-3">
              <div className="h-display text-[36px]">{f.value.toLocaleString()}</div>
              <div className="text-sm text-mist">{f.name}</div>
              {i > 0 ? <div className="mt-1 text-xs text-leaf">{top ? Math.round((f.value / top) * 100) : 0}% of visitors</div> : null}
            </li>
          ))}
        </ol>
      </div>
      <div className="grid grid-cols-2 gap-4 max-[991px]:grid-cols-1">
        <div className={card}><h2 className="h-card m-0 mb-4 text-xl">Where visitors come from</h2><Bars items={s.referrers} /></div>
        <div className={card}><h2 className="h-card m-0 mb-4 text-xl">Most clicked</h2><Bars items={s.targets} /></div>
        <div className={card}><h2 className="h-card m-0 mb-4 text-xl">Devices</h2><Bars items={s.devices} /></div>
        <div className={card}><h2 className="h-card m-0 mb-4 text-xl">Pages</h2><Bars items={s.pages} /></div>
      </div>
    </div>
  );
}

function Leads() {
  const [leads, setLeads] = useState<Lead[] | null>(null);
  useEffect(() => {
    api<{ leads: Lead[] }>('/api/leads').then((d) => setLeads(d.leads)).catch(() => setLeads([]));
  }, []);
  if (!leads) return <p className="text-mist">Loading…</p>;
  return (
    <div className={card}>
      <div className="mb-5 flex items-center justify-between gap-4">
        <h2 className="h-card m-0 text-xl">{leads.length.toLocaleString()} leads</h2>
        <a href="/api/leads?format=csv" className={ghost}>Download CSV</a>
      </div>
      <p className="m-0 mb-5 text-sm text-mist">Everyone who filled in the join popup. Check these against ABC to see who never finished signing up.</p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse text-left text-sm">
          <thead><tr className="border-b border-line text-mist">{['When', 'Name', 'Email', 'Plan', 'Location', 'Came from'].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {leads.map((l) => (
              <tr key={l.id} className="border-b border-line/60">
                <td className="px-3 py-2 whitespace-nowrap">{new Date(l.created_at).toLocaleString()}</td>
                <td className="px-3 py-2">{l.first_name} {l.last_name}</td>
                <td className="px-3 py-2"><a href={`mailto:${l.email}`} className="text-blue underline">{l.email}</a></td>
                <td className="px-3 py-2">{PLAN_LABELS[l.plan as keyof typeof PLAN_LABELS] || l.plan}</td>
                <td className="px-3 py-2 capitalize">{l.location}</td>
                <td className="px-3 py-2">{l.source || 'Direct'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!leads.length ? <p className="m-0 py-6 text-sm text-mist">No leads yet.</p> : null}
      </div>
    </div>
  );
}

function Heatmap() {
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [data, setData] = useState<{ points: [number, number][]; reach: number[]; visits: number } | null>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const W = device === "desktop" ? 1100 : 390;
  const H = 760;

  useEffect(() => {
    setData(null);
    api<{ points: [number, number][]; reach: number[]; visits: number }>(`/api/admin/heatmap?device=${device}&path=/`).then(setData).catch(() => setData({ points: [], reach: [], visits: 0 }));
  }, [device]);

  const draw = useCallback(() => {
    const win = frame.current?.contentWindow;
    const ctx = canvas.current?.getContext('2d');
    if (!win || !ctx || !data) return;
    const docH = win.document.documentElement.scrollHeight;
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    for (const [x, y] of data.points) {
      const px = x * W;
      const py = y * docH - win.scrollY;
      if (py < -60 || py > H + 60) continue;
      const g = ctx.createRadialGradient(px, py, 0, px, py, 46);
      g.addColorStop(0, 'rgba(255,70,30,0.55)');
      g.addColorStop(0.5, 'rgba(255,190,40,0.22)');
      g.addColorStop(1, 'rgba(255,190,40,0)');
      ctx.fillStyle = g;
      ctx.fillRect(px - 46, py - 46, 92, 92);
    }
  }, [data, W]);

  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    let win: Window | null = null;
    const attach = () => {
      win = el.contentWindow;
      win?.addEventListener('scroll', draw, { passive: true });
      draw();
    };
    el.addEventListener('load', attach);
    attach();
    const timer = window.setInterval(draw, 600);
    return () => {
      el.removeEventListener('load', attach);
      win?.removeEventListener('scroll', draw);
      window.clearInterval(timer);
    };
  }, [draw]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        {(['desktop', 'mobile'] as const).map((d) => (
          <button key={d} onClick={() => setDevice(d)} className={`${d === device ? btn : ghost} capitalize`}>{d}</button>
        ))}
        <span className="ml-2 text-sm text-mist">{data ? `${data.points.length.toLocaleString()} clicks, last 30 days. Scroll inside the page to move down.` : 'Loading…'}</span>
      </div>
      <div className="grid grid-cols-[1fr_220px] gap-4 max-[1199px]:grid-cols-1">
        <div className={`${card} overflow-x-auto`}>
          <div className="relative mx-auto" style={{ width: W, height: H }}>
            <iframe ref={frame} key={device} src="/?heatmap=1" title="Home page" width={W} height={H} className="border border-line" />
            <canvas ref={canvas} width={W} height={H} className="pointer-events-none absolute inset-0" />
          </div>
        </div>
        <div className={card}>
          <h2 className="h-card m-0 mb-4 text-xl">How far people scroll</h2>
          {data?.visits ? (
            <ul className="m-0 flex list-none flex-col gap-1 p-0">
              {data.reach.map((n, i) => (
                <li key={i} className="relative px-3 py-1.5 text-sm">
                  <span className="absolute inset-y-0 left-0 bg-blue/15" style={{ width: `${(n / data.visits) * 100}%` }} />
                  <span className="relative flex justify-between"><span>{(i + 1) * 10}% of page</span><span>{Math.round((n / data.visits) * 100)}%</span></span>
                </li>
              ))}
            </ul>
          ) : <p className="m-0 text-sm text-mist">No scroll data yet.</p>}
        </div>
      </div>
    </div>
  );
}

function Schedule() {
  const [rows, setRows] = useState<ClassRow[] | null>(null);
  const [notes, setNotes] = useState<DayNote[]>([]);
  const [saved, setSaved] = useState(true);
  const [note, setNote] = useState('');
  useEffect(() => {
    api<{ classes: ClassRow[]; notes: DayNote[]; saved: boolean }>('/api/schedule')
      .then((d) => { setRows(d.classes); setNotes(d.notes); setSaved(d.saved); })
      .catch(() => setRows([]));
  }, []);
  if (!rows) return <p className="text-mist">Loading…</p>;
  const set = (i: number, patch: Partial<ClassRow>) => setRows(rows.map((r, k) => (k === i ? { ...r, ...patch } : r)));
  const save = async () => {
    setNote('Saving…');
    try {
      const d = await api<{ classes: ClassRow[]; notes: DayNote[] }>('/api/schedule', { method: 'PUT', body: JSON.stringify({ classes: rows, notes }) });
      setRows(d.classes);
      setNotes(d.notes);
      setSaved(true);
      setNote('Saved. The public schedule page is updated.');
    } catch (e) {
      setNote(e instanceof Error ? e.message : 'Could not save.');
    }
  };
  return (
    <div className="flex flex-col gap-4">
      <datalist id="class-names">{CLASS_NAMES.map((n) => <option key={n} value={n} />)}</datalist>
      {saved ? null : <p className="m-0 border-l-4 border-blue bg-elev px-4 py-3 text-sm">This is the built-in December schedule. Change anything and press Save to make it yours.</p>}
      <div className="flex flex-wrap items-center gap-3">
        <button onClick={save} className={btn}>Save schedule</button>
        <a href="/schedule" target="_blank" className={ghost}>View public page</a>
        <span className="text-sm text-mist">{note}</span>
      </div>
      <div className={card}>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="h-card m-0 text-xl">Closures and notes</h2>
          <button onClick={() => setNotes([...notes, { date: '', note: '', closed: true }])} className={ghost}>Add date</button>
        </div>
        <p className="m-0 mb-4 text-sm text-mist">Holidays and one-off changes. A closed date hides that day's classes on the public page.</p>
        <div className="flex flex-col gap-2">
          {notes.map((n, i) => (
            <div key={i} className="grid grid-cols-[170px_1fr_110px_40px] items-center gap-2 max-[767px]:grid-cols-2">
              <input type="date" aria-label="Date" value={n.date} onChange={(e) => setNotes(notes.map((x, k) => (k === i ? { ...x, date: e.target.value } : x)))} className={input} />
              <input aria-label="Note" placeholder="What members should know" value={n.note} onChange={(e) => setNotes(notes.map((x, k) => (k === i ? { ...x, note: e.target.value } : x)))} className={input} />
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={n.closed} onChange={(e) => setNotes(notes.map((x, k) => (k === i ? { ...x, closed: e.target.checked } : x)))} /> Closed</label>
              <button onClick={() => setNotes(notes.filter((_, k) => k !== i))} aria-label="Remove note" className={`${ghost} px-0`}>×</button>
            </div>
          ))}
          {!notes.length ? <p className="m-0 text-sm text-mist">No dated notes.</p> : null}
        </div>
      </div>
      {DAYS.map((day, d) => (
        <div key={day} className={card}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="h-card m-0 text-xl">{day}</h2>
            <button onClick={() => setRows([...rows, { day: d, start_time: '09:00', duration: 60, name: '', instructor: '', room: '' }])} className={ghost}>Add class</button>
          </div>
          <div className="flex flex-col gap-2">
            {rows.map((r, i) => r.day !== d ? null : (
              <div key={i} className="grid grid-cols-[110px_90px_1.4fr_1fr_1fr_40px] gap-2 max-[991px]:grid-cols-2">
                <input type="time" aria-label="Start time" value={r.start_time} onChange={(e) => set(i, { start_time: e.target.value })} className={input} />
                <input type="number" aria-label="Minutes" min={10} max={240} step={5} value={r.duration} onChange={(e) => set(i, { duration: Number(e.target.value) })} className={input} />
                <input aria-label="Class" list="class-names" placeholder="Class" value={r.name} onChange={(e) => set(i, { name: e.target.value })} className={input} />
                <input aria-label="Instructor" placeholder="Instructor" value={r.instructor || ''} onChange={(e) => set(i, { instructor: e.target.value })} className={input} />
                <input aria-label="Room" placeholder="Room" value={r.room || ''} onChange={(e) => set(i, { room: e.target.value })} className={input} />
                <button onClick={() => setRows(rows.filter((_, k) => k !== i))} aria-label={`Remove ${r.name || 'class'}`} className={`${ghost} px-0`}>×</button>
              </div>
            ))}
            {!rows.some((r) => r.day === d) ? <p className="m-0 text-sm text-mist">No classes.</p> : null}
          </div>
        </div>
      ))}
    </div>
  );
}

function Links() {
  const [cfg, setCfg] = useState<SignupLinks | null>(null);
  const [note, setNote] = useState('');
  useEffect(() => {
    api<SignupLinks>('/api/signup-links').then(setCfg).catch(() => setCfg(null));
  }, []);
  if (!cfg) return <p className="text-mist">Loading…</p>;
  const setLoc = (i: number, patch: Partial<SignupLinks['locations'][number]>) => setCfg({ ...cfg, locations: cfg.locations.map((l, k) => (k === i ? { ...l, ...patch } : l)) });
  const save = async () => {
    setNote('Saving…');
    try {
      setCfg(await api<SignupLinks>('/api/signup-links', { method: 'PUT', body: JSON.stringify(cfg) }));
      setNote('Saved. The join popup uses these links now.');
    } catch (e) {
      setNote(e instanceof Error ? e.message : 'Could not save.');
    }
  };
  return (
    <div className="flex flex-col gap-4">
      <div className={card}>
        <p className="m-0 mb-4 text-sm text-mist">When someone picks a plan and a location in the join popup, they are sent to the link below after their details are saved. A plan with no link uses the default.</p>
        <label className="flex flex-col gap-2 text-sm text-mist">Default link<input value={cfg.defaultUrl} onChange={(e) => setCfg({ ...cfg, defaultUrl: e.target.value })} className={input} /></label>
      </div>
      {cfg.locations.map((loc, i) => (
        <div key={i} className={card}>
          <div className="mb-4 flex items-end gap-3">
            <label className="flex flex-1 flex-col gap-2 text-sm text-mist">Location name<input value={loc.name} onChange={(e) => setLoc(i, { name: e.target.value })} className={input} /></label>
            <button onClick={() => setCfg({ ...cfg, locations: cfg.locations.filter((_, k) => k !== i) })} className={ghost}>Remove</button>
          </div>
          <div className="grid grid-cols-2 gap-3 max-[767px]:grid-cols-1">
            {PLAN_KEYS.map((k) => (
              <label key={k} className="flex flex-col gap-2 text-sm text-mist">{PLAN_LABELS[k]}
                <input placeholder="https://" value={loc.links[k] || ''} onChange={(e) => setLoc(i, { links: { ...loc.links, [k]: e.target.value } })} className={input} />
              </label>
            ))}
          </div>
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-3">
        <button onClick={() => setCfg({ ...cfg, locations: [...cfg.locations, { id: '', name: '', links: {} }] })} className={ghost}>Add location</button>
        <button onClick={save} className={btn}>Save links</button>
        <span className="text-sm text-mist">{note}</span>
      </div>
    </div>
  );
}

export default function Admin() {
  const [auth, setAuth] = useState<{ signedIn: boolean; configured: boolean } | null>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]>('Overview');
  const [error, setError] = useState('');
  useEffect(() => {
    api<{ signedIn: boolean; configured: boolean }>('/api/admin/login').then(setAuth).catch(() => setAuth({ signedIn: false, configured: true }));
  }, []);

  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    try {
      await api('/api/admin/login', { method: 'POST', body: JSON.stringify({ password: new FormData(e.currentTarget).get('password') }) });
      setAuth({ signedIn: true, configured: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign in.');
    }
  }

  if (!auth) return <main className="min-h-screen bg-ink p-10 text-mist">Loading…</main>;
  if (!auth.signedIn) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-ink p-6 text-fg">
        <form onSubmit={login} className="flex w-full max-w-[380px] flex-col gap-4 bg-elev p-8">
          <h1 className="h-card m-0 text-2xl">Get Fit admin</h1>
          {auth.configured ? null : <p className="m-0 text-sm text-red-500">No admin password is set on the server yet. Add ADMIN_PASSWORD in the host settings.</p>}
          <input name="password" type="password" aria-label="Password" autoComplete="current-password" required placeholder="Password" className={input} />
          <button type="submit" className={btn}>Sign in</button>
          {error ? <p role="alert" className="m-0 text-sm text-red-500">{error}</p> : null}
        </form>
      </main>
    );
  }
  return (
    <main className="min-h-screen bg-ink text-fg">
      <header className="sticky top-0 z-10 border-b border-line bg-elev">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center gap-2 px-6 py-3">
          <span className="font-display mr-6 text-xl font-bold uppercase">Get<span className="text-leaf">/</span>Fit admin</span>
          {TABS.map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`h-10 px-4 text-base ${t === tab ? 'bg-blue text-on-blue' : 'text-mist hover:text-fg'}`}>{t}</button>
          ))}
          <a href="/" className="ml-auto text-sm text-mist hover:text-fg">View site</a>
          <button onClick={() => api('/api/admin/logout', { method: 'POST' }).then(() => setAuth({ signedIn: false, configured: true }))} className="text-sm text-mist hover:text-fg">Sign out</button>
        </div>
      </header>
      <div className="mx-auto max-w-[1500px] p-6">
        {tab === 'Overview' ? <Overview /> : tab === 'Leads' ? <Leads /> : tab === 'Heatmap' ? <Heatmap /> : tab === 'Schedule' ? <Schedule /> : <Links />}
      </div>
    </main>
  );
}
