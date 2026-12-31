'use client';

import { useEffect, useMemo, useState } from 'react';
import { CLASS_TYPES, DAYS, LEVELS, clock, typeFor, type ClassRow, type DayNote, type Level } from '@/lib/schedule';

const TONE: Record<Level, string> = {
  Gentle: 'border-leaf text-leaf',
  Moderate: 'border-[#b45309] text-[#b45309] dark:border-[#fbbf24] dark:text-[#fbbf24]',
  Strength: 'border-blue text-blue',
  Intense: 'border-red-500 text-red-500',
  'Mind & Body': 'border-[#7c3aed] text-[#7c3aed] dark:border-[#c4b5fd] dark:text-[#c4b5fd]',
};
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function LevelTag({ level }: { level: Level }) {
  return <span className={`inline-flex h-6 items-center border px-2 text-[11px] font-bold uppercase tracking-[0.08em] ${TONE[level]}`}>{level}</span>;
}

/** Week strip with the real dates, a day's classes as a clean list, a filter by intensity, and the class guide. */
export function ScheduleView({ classes, notes }: { classes: ClassRow[]; notes: DayNote[] }) {
  // Monday of the current week. Set after mount so the server and the visitor's clock never disagree.
  const [monday, setMonday] = useState<Date | null>(null);
  const [day, setDay] = useState(0);
  const [level, setLevel] = useState<Level | 'All'>('All');

  useEffect(() => {
    const now = new Date();
    const index = (now.getDay() + 6) % 7;
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - index);
    setMonday(start);
    setDay(index);
  }, []);

  const week = useMemo(() => DAYS.map((name, i) => {
    const date = monday ? new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i) : null;
    const note = date ? notes.find((n) => n.date === iso(date)) : undefined;
    return { name, date, note, classes: classes.filter((c) => c.day === i).sort((a, b) => a.start_time.localeCompare(b.start_time)) };
  }), [classes, notes, monday]);

  const today = week[day];
  const shown = today.note?.closed ? [] : today.classes.filter((c) => level === 'All' || typeFor(c.name)?.level === level);
  const usedLevels = LEVELS.filter((l) => classes.some((c) => typeFor(c.name)?.level === l));
  const guide = CLASS_TYPES.filter((t) => classes.some((c) => t.match.test(c.name)));
  const shift = (weeks: number) => monday && setMonday(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + weeks * 7));

  return (
    <div className="flex flex-col gap-16">
      <section aria-label="Weekly schedule" className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 max-[479px]:w-full">
            <button onClick={() => shift(-1)} aria-label="Previous week" className="flex h-11 w-11 shrink-0 items-center justify-center border border-line text-xl hover:border-blue">‹</button>
            <div className="min-w-[210px] text-center font-display text-xl uppercase max-[479px]:min-w-0 max-[479px]:flex-1 max-[479px]:text-lg">
              {monday ? `Week of ${monday.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}` : 'This week'}
            </div>
            <button onClick={() => shift(1)} aria-label="Next week" className="flex h-11 w-11 shrink-0 items-center justify-center border border-line text-xl hover:border-blue">›</button>
          </div>
          <div role="group" aria-label="Filter by intensity" className="flex flex-wrap gap-2">
            {(['All', ...usedLevels] as const).map((l) => (
              <button key={l} onClick={() => setLevel(l)} aria-pressed={level === l} className={`h-11 border px-4 text-sm font-medium transition-colors ${level === l ? 'border-blue bg-blue text-on-blue' : 'border-line text-fg hover:border-blue'}`}>
                {l === 'All' ? 'All classes' : l}
              </button>
            ))}
          </div>
        </div>

        <div role="tablist" aria-label="Day" className="grid grid-cols-7 gap-2 max-[767px]:gap-1">
          {week.map((d, i) => (
            <button key={d.name} role="tab" aria-selected={i === day} onClick={() => setDay(i)} className={`flex flex-col items-center gap-1 border py-3 transition-colors ${i === day ? 'border-blue bg-blue text-on-blue' : 'border-line bg-elev text-fg hover:border-blue'}`}>
              <span className="text-xs uppercase tracking-[0.1em] opacity-80"><span className="max-[767px]:hidden">{d.name}</span><span className="min-[768px]:hidden">{d.name.slice(0, 3)}</span></span>
              <span className="font-display text-2xl leading-none">{d.date ? d.date.getDate() : ''}</span>
              <span className="text-[11px] opacity-80">
                {d.note?.closed ? 'Closed' : d.classes.length ? <>{d.classes.length}<span className="max-[767px]:hidden"> {d.classes.length === 1 ? 'class' : 'classes'}</span></> : <><span className="max-[767px]:hidden">No classes</span><span className="min-[768px]:hidden">0</span></>}
              </span>
            </button>
          ))}
        </div>

        {today.note ? <p className="m-0 border-l-4 border-blue bg-elev px-5 py-4 text-lg">{today.note.note}</p> : null}

        {shown.length ? (
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {shown.map((c, i) => {
              const type = typeFor(c.name);
              return (
                <li key={i} className="grid grid-cols-[170px_1fr_auto] items-center gap-6 bg-elev px-6 py-5 max-[767px]:grid-cols-1 max-[767px]:gap-2 max-[767px]:px-5">
                  <div className="text-mist">
                    <span className="font-display text-2xl text-fg">{clock(c.start_time)}</span>
                    <span className="block text-sm">to {clock(c.start_time, c.duration)}</span>
                  </div>
                  <div>
                    <h3 className="m-0 font-display text-[26px] font-semibold uppercase leading-tight">{c.name}</h3>
                    <p className="m-0 text-base text-mist">{[c.instructor ? `with ${c.instructor}` : null, c.room, `${c.duration} min`].filter(Boolean).join(' · ')}</p>
                  </div>
                  {type ? <LevelTag level={type.level} /> : <span />}
                </li>
              );
            })}
          </ul>
        ) : today.note?.closed ? null : (
          <p className="m-0 bg-elev px-6 py-8 text-mist">{today.classes.length ? 'No classes at that intensity today. Try another day or clear the filter.' : 'No classes today. The gym floor is all yours.'}</p>
        )}
      </section>

      {guide.length ? (
        <section aria-labelledby="guide-title" className="flex flex-col gap-6">
          <h2 id="guide-title" className="h-section m-0 text-[clamp(30px,3.4vw,48px)]">Find the class that fits your goal</h2>
          <div className="grid grid-cols-4 gap-4 max-[1199px]:grid-cols-2 max-[479px]:grid-cols-1">
            {guide.map((t) => (
              <article key={t.name} className="flex flex-col items-start gap-3 bg-elev p-6">
                <LevelTag level={t.level} />
                <h3 className="m-0 font-display text-2xl font-semibold uppercase">{t.name}</h3>
                <p className="m-0 text-base text-mist">{t.body}</p>
              </article>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
