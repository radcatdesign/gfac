import type { Metadata } from 'next';
import { loadSchedule } from '@/lib/server/schedule';
import { Download } from 'lucide-react';
import { ScheduleView } from '@/components/ScheduleView';
import { ScheduleSubscribe } from '@/components/ScheduleSubscribe';
import { Button } from '@/components/ui/Button';
import { Tag } from '@/components/ui/Tag';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Class schedule',
  description: 'This week at Get Fit Athletic Club in Indianapolis: every group fitness class, with times, instructors and intensity.',
};

export default async function SchedulePage() {
  const { classes, notes } = await loadSchedule();
  return (
    <main className="bg-ink pt-[160px] pb-[120px] text-fg max-[767px]:pt-[120px]">
      <div className="container-site flex flex-col gap-14">
        <div className="flex flex-col items-start gap-6">
          <Tag>class schedule</Tag>
          <h1 className="h-display m-0 text-[clamp(44px,6vw,92px)]">Put it on your calendar.</h1>
          <p className="m-0 max-w-[620px] text-mist">Every class is unlimited with Premier. Pick a time, show up, and let the room do the rest.</p>
          <Button href="/schedule/pdf" variant="outline" data-track="Download schedule PDF" className="gap-3 max-[479px]:h-12 max-[479px]:w-full max-[479px]:gap-2 max-[479px]:px-3 max-[479px]:text-[15px]">
            <Download aria-hidden className="h-5 w-5" strokeWidth={1.75} />
            Download the schedule (PDF)
          </Button>
        </div>
        <ScheduleView classes={classes} notes={notes} />
        <ScheduleSubscribe />
        <div className="flex flex-wrap gap-4">
          <Button href="/#trial" variant="trial">Try a class free</Button>
          <Button href="/#pricing" variant="outline">See membership plans</Button>
        </div>
      </div>
    </main>
  );
}
