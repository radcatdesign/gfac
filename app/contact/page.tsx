import type { Metadata } from 'next';
import { MapPin, Phone } from 'lucide-react';
import { ContactForm } from '@/components/forms';
import { Button } from '@/components/ui/Button';
import { Tag } from '@/components/ui/Tag';
import { links, site } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Contact us',
  description: `Questions about membership, classes or your account? Message Get Fit Athletic Club in Indianapolis or call ${site.phone}.`,
};

export default function ContactPage() {
  return (
    <main className="bg-ink pt-[160px] pb-[120px] text-fg max-[767px]:pt-[120px]">
      <div className="container-site grid grid-cols-[1fr_minmax(0,640px)] gap-16 max-[1099px]:grid-cols-1 max-[1099px]:gap-12">
        <div className="flex flex-col items-start gap-8">
          <Tag>contact us</Tag>
          <h1 className="h-display m-0 text-[clamp(44px,6vw,92px)]">Talk to a real person.</h1>
          <p className="m-0 max-w-[520px] text-mist">Membership, classes, your account, anything. Send a message and the Indianapolis team will get back to you as quickly as they can.</p>
          <div className="flex flex-col items-start gap-5 text-xl">
            <a href={site.phoneHref} className="flex items-center gap-3 text-fg no-underline hover:text-blue">
              <Phone aria-hidden className="h-7 w-7" strokeWidth={1.5} />
              {site.phone}
            </a>
            <a href={site.mapHref} target="_blank" rel="noopener noreferrer" className="flex items-start gap-3 text-fg no-underline hover:text-blue">
              <MapPin aria-hidden className="h-7 w-7 shrink-0" strokeWidth={1.5} />
              <span>
                {site.address.street}
                <br />
                {site.address.cityLine}
              </span>
            </a>
          </div>
          <div className="flex flex-wrap gap-4">
            <Button href={links.schedule} variant="outline">Class schedule</Button>
            <Button href="/#trial" variant="trial">Free 3-day pass</Button>
          </div>
        </div>
        <div className="bg-elev p-12 max-[479px]:p-7">
          <h2 className="h-card m-0 mb-6 text-[30px]">Send us a message</h2>
          <ContactForm />
        </div>
      </div>
    </main>
  );
}
