import type { Metadata } from 'next';
import { sql } from '@/lib/server/db';
import { Button } from '@/components/ui/Button';
import { Tag } from '@/components/ui/Tag';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Class schedule',
  description: 'This week at Get Fit Athletic Club in Indianapolis: every group fitness class, with times, instructors and rooms.',
};

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const time = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

export default async function SchedulePage() {
  const rows = await sql('select day, start_time, duration, name, instructor, room from schedule order by day, start_time, name').catch(() => []);
  return (
    <main className="bg-ink pt-[160px] pb-[120px] text-fg max-[767px]:pt-[120px]">
      <div className="container-site">
        <div className="mb-16 flex flex-col items-start gap-6">
          <Tag>class schedule</Tag>
          <h1 className="h-display m-0 text-[clamp(44px,6vw,92px)]">Put it on your calendar.</h1>
          <p className="m-0 max-w-[620px] text-mist">Every class is unlimited with Premier. Pick a time, show up, and let the room do the rest.</p>
        </div>

        {rows.length === 0 ? (
          <p className="m-0 bg-elev p-10 text-mist">The schedule is being updated. Call (317) 357-4653 for today's classes.</p>
        ) : (
          <div className="grid grid-cols-7 gap-3 max-[1199px]:grid-cols-4 max-[767px]:grid-cols-2 max-[479px]:grid-cols-1">
            {DAYS.map((day, i) => (
              <section key={day} className="flex flex-col gap-3">
                <h2 className="h-card m-0 border-b-2 border-blue pb-3 text-[22px]">{day}</h2>
                {rows.filter((r) => r.day === i).length === 0 ? <p className="m-0 text-sm text-mist">No classes</p> : null}
                {rows
                  .filter((r) => r.day === i)
                  .map((r, k) => (
                    <article key={k} className="flex flex-col gap-1 bg-elev p-4">
                      <div className="text-sm text-leaf">
                        {time(String(r.start_time))} · {String(r.duration)} min
                      </div>
                      <div className="font-display text-xl uppercase">{String(r.name)}</div>
                      <div className="text-sm text-mist">{[r.instructor, r.room].filter(Boolean).join(' · ')}</div>
                    </article>
                  ))}
              </section>
            ))}
          </div>
        )}

        <div className="mt-16 flex flex-wrap gap-4">
          <Button href="/#trial" variant="trial">Try a class free</Button>
          <Button href="/#pricing" variant="outline">See membership plans</Button>
        </div>
      </div>
    </main>
  );
}
