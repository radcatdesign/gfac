'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { PLAN_KEYS, PLAN_LABELS, type SignupLinks } from '@/lib/signup';
import { CLASS_TYPES, DEFAULT_WEEK, type ClassRow, type DayNote } from '@/lib/schedule';
import { api, btn, card, ghost, input, type Item } from './shared';
import { Campaigns, Realtime, Requests, Subscribers } from './more';
import { Check, Lock, Upload } from 'lucide-react';
import { FEATURES, FEATURE_KEYS, UPGRADES, type Feature } from '@/lib/plan';

type Stats = { days: number; visitors: number; views: number; leads: number; avgScroll: number; daily: { day: string; views: number; visitors: number }[]; referrers: Item[]; devices: Item[]; pages: Item[]; targets: Item[]; funnel: Item[] };
type Lead = { id: number; created_at: string; first_name: string; last_name: string; email: string; plan: string; location: string; source: string | null; campaign: string | null };

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const CLASS_NAMES = [...new Set([...DEFAULT_WEEK.map((c) => c.name), ...CLASS_TYPES.map((t) => t.name)])].sort();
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
        <h2 className="h-card m-0 text-xl">{leads.length.toLocaleString()} membership {leads.length === 1 ? 'signup' : 'signups'} started</h2>
        <a href="/api/leads?format=csv" className={ghost}>Download CSV</a>
      </div>
      <p className="m-0 mb-5 text-sm text-mist">Everyone who filled in the join popup. Check these against ABC to see who never finished signing up.</p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] border-collapse text-left text-sm">
          <thead><tr className="border-b border-line text-mist">{['When', 'Name', 'Email', 'Plan', 'Location', 'Came from', 'Campaign'].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {leads.map((l) => (
              <tr key={l.id} className="border-b border-line/60">
                <td className="px-3 py-2 whitespace-nowrap">{new Date(l.created_at).toLocaleString()}</td>
                <td className="px-3 py-2">{l.first_name} {l.last_name}</td>
                <td className="px-3 py-2"><a href={`mailto:${l.email}`} className="text-blue underline">{l.email}</a></td>
                <td className="px-3 py-2">{PLAN_LABELS[l.plan as keyof typeof PLAN_LABELS] || l.plan}</td>
                <td className="px-3 py-2 capitalize">{l.location}</td>
                <td className="px-3 py-2">{l.source || 'Direct'}</td>
                <td className="px-3 py-2">{l.campaign || ''}</td>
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
  const [drag, setDrag] = useState(false);
  const [read, setRead] = useState<{ state: 'idle' | 'reading' | 'done' | 'error'; text: string; warnings: string[] }>({ state: 'idle', text: '', warnings: [] });
  const picker = useRef<HTMLInputElement>(null);
  // Reads a calendar PDF and fills the editor with what it says. Nothing is saved until Save schedule is pressed.
  const importPdf = async (file: File | undefined) => {
    if (!file) return;
    if (file.type && file.type !== 'application/pdf') return setRead({ state: 'error', text: 'That is not a PDF. Drop the monthly calendar PDF here.', warnings: [] });
    setRead({ state: 'reading', text: `Reading ${file.name}…`, warnings: [] });
    try {
      const res = await fetch('/api/schedule/import', { method: 'POST', headers: { 'Content-Type': 'application/pdf' }, body: file });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || 'That PDF could not be read.');
      setRows(d.classes);
      setNotes(d.notes);
      setSaved(true);
      setNote('Not saved yet.');
      setRead({ state: 'done', text: `Read ${d.classes.length} weekly classes${d.notes.length ? ` and ${d.notes.length} ${d.notes.length === 1 ? 'closure' : 'closures'}` : ''} from ${file.name} (${d.month}, ${d.weeks} weeks). Check the list below, then press Save schedule to publish it.`, warnings: d.warnings || [] });
    } catch (e) {
      setRead({ state: 'error', text: e instanceof Error ? e.message : 'That PDF could not be read.', warnings: [] });
    }
  };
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
      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); importPdf(e.dataTransfer.files[0]); }}
        className={`flex flex-col items-center gap-3 border-2 border-dashed px-6 py-8 text-center transition-colors ${drag ? 'border-blue bg-blue/10' : 'border-line bg-elev'}`}
      >
        <Upload aria-hidden className="h-8 w-8 text-mist" strokeWidth={1.5} />
        <div className="h-card text-xl">Drop the new monthly calendar PDF here</div>
        <p className="m-0 max-w-[560px] text-sm text-mist">The classes, times and instructors are read from the PDF and loaded into the editor below. You review them, then save. Nothing changes on the site until you do.</p>
        <button type="button" onClick={() => picker.current?.click()} className={ghost}>Or choose a file</button>
        <input ref={picker} type="file" accept="application/pdf,.pdf" className="sr-only" aria-label="Calendar PDF" onChange={(e) => { importPdf(e.target.files?.[0]); e.target.value = ''; }} />
      </div>
      {read.state !== 'idle' ? (
        <div role="status" className={`border-l-4 bg-elev px-4 py-3 text-sm ${read.state === 'error' ? 'border-red-500' : read.state === 'done' ? 'border-leaf' : 'border-blue'}`}>
          <p className="m-0 text-base">{read.text}</p>
          {read.warnings.length ? <ul className="m-0 mt-2 flex list-disc flex-col gap-1 pl-5 text-mist">{read.warnings.map((w) => <li key={w}>{w}</li>)}</ul> : null}
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        <button onClick={save} className={btn}>Save schedule</button>
        <a href="/schedule" target="_blank" className={ghost}>View public page</a>
        <a href="/schedule/pdf" className={ghost}>Download PDF</a>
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
  return <Panel onSignOut={() => api('/api/admin/logout', { method: 'POST' }).then(() => setAuth({ signedIn: false, configured: true }))} />;
}

type Plan = { unlocked: Feature[]; upgradeUrl: string; waiting: Record<string, number> };
const SCREENS: Record<Feature, () => React.ReactNode> = {
  overview: () => <Overview />,
  realtime: () => <Realtime />,
  heatmap: () => <Heatmap />,
  schedule: () => <Schedule />,
  links: () => <Links />,
  leads: () => <div className="flex flex-col gap-6"><Requests /><Leads /></div>,
  campaigns: () => <Campaigns />,
  subscribers: () => <Subscribers />,
};
const GROUPS = [...new Set(FEATURE_KEYS.map((f) => FEATURES[f].group))];

/** What a locked feature shows: what it does, how much is already waiting, and the way to turn it on. */
function Locked({ feature, plan }: { feature: Feature; plan: Plan }) {
  const info = UPGRADES[feature];
  const waiting = plan.waiting[feature] || 0;
  const noun = feature === 'leads' ? ['lead is', 'leads are'] : feature === 'subscribers' ? ['subscriber is', 'subscribers are'] : ['campaign is', 'campaigns are'];
  return (
    <div className="mx-auto mt-6 flex max-w-[720px] flex-col items-start gap-6 bg-elev p-12 max-[479px]:p-7">
      <span className="inline-flex items-center gap-2 border border-line px-3 py-1 text-sm uppercase tracking-[0.12em] text-mist"><Lock aria-hidden className="h-4 w-4" />Not on your plan yet</span>
      <h1 className="h-display m-0 text-[clamp(32px,4vw,52px)]">{info.title}</h1>
      <p className="m-0 text-lg text-mist">{info.body}</p>
      {waiting ? <p className="m-0 border-l-4 border-leaf bg-ink px-5 py-4 text-lg"><b className="font-medium">{waiting.toLocaleString()} {waiting === 1 ? noun[0] : noun[1]}</b> already waiting for you here.</p> : null}
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {info.points.map((point) => <li key={point} className="flex items-center gap-3 text-lg"><Check aria-hidden className="h-5 w-5 shrink-0 text-leaf" />{point}</li>)}
      </ul>
      {plan.upgradeUrl ? (
        <a href={plan.upgradeUrl} target="_blank" rel="noopener noreferrer" className="btn-type inline-flex h-[56px] items-center justify-center border border-green bg-green px-8 text-xl text-on-green no-underline hover:brightness-90">Upgrade my plan</a>
      ) : (
        <p className="m-0 text-base text-mist">To add {FEATURES[feature].label.toLowerCase()} to your monthly plan, contact your site team.</p>
      )}
      <p className="m-0 text-sm text-mist">Nothing is lost while this is locked. The site keeps collecting, and it all appears the moment you upgrade.</p>
    </div>
  );
}

function Panel({ onSignOut }: { onSignOut: () => void }) {
  const [plan, setPlan] = useState<Plan | null>(null);
  const [tab, setTab] = useState<Feature>('overview');
  useEffect(() => {
    api<Plan>('/api/admin/plan').then(setPlan).catch(() => setPlan({ unlocked: FEATURE_KEYS.filter((f) => FEATURES[f].base), upgradeUrl: '', waiting: {} }));
  }, []);
  if (!plan) return <main className="min-h-screen bg-ink p-10 text-mist">Loading…</main>;
  const open = (f: Feature) => plan.unlocked.includes(f);
  return (
    <main className="min-h-screen bg-ink text-fg min-[992px]:grid min-[992px]:grid-cols-[250px_1fr]">
      <aside className="z-10 flex flex-col gap-6 border-line bg-elev p-5 max-[991px]:sticky max-[991px]:top-0 max-[991px]:gap-3 max-[991px]:border-b max-[991px]:p-3 min-[992px]:sticky min-[992px]:top-0 min-[992px]:h-screen min-[992px]:overflow-y-auto min-[992px]:border-r">
        <div className="flex items-center justify-between px-2">
          <span className="font-display text-2xl font-bold uppercase">Get<span className="text-leaf">/</span>Fit <span className="text-base font-medium tracking-[0.12em] text-mist">admin</span></span>
          <button onClick={onSignOut} className="text-sm text-mist hover:text-fg min-[992px]:hidden">Sign out</button>
        </div>
        <nav aria-label="Admin" className="flex flex-col gap-6 max-[991px]:flex-row max-[991px]:gap-1 max-[991px]:overflow-x-auto">
          {GROUPS.map((group) => (
            <div key={group} className="flex flex-col gap-1 max-[991px]:flex-row">
              <div className="px-3 pb-1 text-xs uppercase tracking-[0.16em] text-mist max-[991px]:hidden">{group}</div>
              {FEATURE_KEYS.filter((f) => FEATURES[f].group === group).map((f) => (
                <button key={f} onClick={() => setTab(f)} aria-current={f === tab ? 'page' : undefined} className={`flex h-11 shrink-0 items-center justify-between gap-3 px-3 text-left text-base whitespace-nowrap transition-colors ${f === tab ? 'bg-blue text-on-blue' : open(f) ? 'text-fg hover:bg-ink' : 'text-mist hover:bg-ink'}`}>
                  {FEATURES[f].label}
                  {open(f) ? null : <Lock aria-label="Locked" className="h-4 w-4 shrink-0 opacity-70" />}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-1 border-t border-line pt-4 max-[991px]:hidden">
          <a href="/" className="px-3 py-2 text-sm text-mist no-underline hover:text-fg">View site</a>
          <button onClick={onSignOut} className="px-3 py-2 text-left text-sm text-mist hover:text-fg">Sign out</button>
        </div>
      </aside>
      <div className="min-w-0 p-8 max-[991px]:p-4">
        <div className="mx-auto max-w-[1400px]">{open(tab) ? SCREENS[tab]() : <Locked feature={tab} plan={plan} />}</div>
      </div>
    </main>
  );
}
