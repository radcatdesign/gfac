import type { Metadata } from 'next';
import { CareersForm } from '@/components/forms';
import { Tag } from '@/components/ui/Tag';
import { careerRoles, site } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Careers',
  description: 'Work at Get Fit Athletic Club in Indianapolis. See the roles we hire for and apply in a minute.',
};

export default function CareersPage() {
  return (
    <main className="bg-ink pt-[160px] pb-[120px] text-fg max-[767px]:pt-[120px]">
      <div className="container-site grid grid-cols-[1fr_minmax(0,600px)] gap-16 max-[1099px]:grid-cols-1 max-[1099px]:gap-12">
        <div className="flex flex-col items-start gap-8">
          <Tag>careers</Tag>
          <h1 className="h-display m-0 text-[clamp(44px,6vw,92px)]">Help people hit their goals.</h1>
          <p className="m-0 max-w-[540px] text-mist">Every member walks in with something they want to change. The people who work here are the reason they keep coming back. If that sounds like your kind of job, apply.</p>
          <div className="w-full">
            <h2 className="m-0 mb-4 font-display text-[22px] uppercase tracking-[0.08em]">Roles at our {site.city} club</h2>
            <ul className="m-0 flex list-none flex-col p-0">
              {careerRoles.map((role, i) => (
                <li key={role} className="flex items-baseline gap-5 border-t border-line py-4 text-xl last:border-b">
                  <span className="font-display text-sm tracking-[0.2em] text-mist">{String(i + 1).padStart(2, '0')}</span>
                  {role}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="self-start bg-elev p-12 max-[479px]:p-7">
          <h2 className="h-card m-0 mb-2 text-[30px]">Take the first step</h2>
          <p className="m-0 mb-6 text-mist">Pick a role and tell us how to reach you. It takes a minute.</p>
          <CareersForm />
        </div>
      </div>
    </main>
  );
}
