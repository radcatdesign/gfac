'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { nav, site } from '@/lib/site';
import { Button } from '@/components/ui/Button';
import { ThemeToggle } from '@/components/ThemeToggle';

gsap.registerPlugin(ScrollTrigger);

export function Logo({ className = '' }: { className?: string }) {
  return (
    <a href="/#top" aria-label={`${site.name} home`} className={`flex items-center gap-3 text-inherit no-underline ${className}`}>
      <span className="font-display text-[28px] font-bold uppercase leading-none tracking-tight">
        Get<span className="text-leaf">/</span>Fit
      </span>
      <span className="hidden border-l border-current/30 pl-3 text-[11px] font-medium uppercase leading-tight tracking-[0.18em] opacity-70 min-[480px]:block">
        Athletic
        <br />
        Club
      </span>
    </a>
  );
}

export function Navbar() {
  const [open, setOpen] = useState(false);
  // Only the home page opens on a dark photo. Everywhere else the bar sits on the page colour from the start.
  const overHero = usePathname() === '/';
  const openRef = useRef(false);
  const barRef = useRef<HTMLElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);

  // Safety net: whatever the screen, zoom or browser text size, if the full menu does not fit inside the page
  // margins the bar switches to the menu button instead of running past them.
  useEffect(() => {
    const bar = barRef.current;
    const row = rowRef.current;
    if (!bar || !row) return;
    const fit = () => {
      bar.dataset.tight = 'false';
      bar.dataset.tight = row.scrollWidth > row.clientWidth + 1 ? 'true' : 'false';
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(row);
    document.fonts?.ready.then(fit).catch(() => {});
    return () => watch.disconnect();
  }, []);
  openRef.current = open;

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const st = ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: (self) => {
        const y = self.scroll();
        bar.dataset.scrolled = y > 40 ? 'true' : 'false';
        if (openRef.current) return;
        const hide = self.direction === 1 && y > 500;
        gsap.to(bar, { yPercent: hide ? -100 : 0, duration: 0.45, ease: 'power3.out', overwrite: true });
      },
    });
    return () => st.kill();
  }, []);

  return (
    <header
      ref={barRef}
      data-scrolled="false"
      className={`group/bar fixed inset-x-0 top-0 z-50 h-[88px] border-b ${overHero ? 'text-on-media data-[scrolled=true]:text-fg' : 'text-fg'} border-transparent transition-[background-color,border-color,height] duration-500 data-[scrolled=true]:h-[72px] data-[scrolled=true]:border-line data-[scrolled=true]:bg-ink/95 data-[scrolled=true]:backdrop-blur-xl max-[767px]:h-[72px]`}
    >
      <div ref={rowRef} className="container-site flex h-full items-center justify-between">
        <Logo />

        <nav aria-label="Main" className="flex items-center group-data-[tight=true]/bar:hidden max-[1099px]:hidden">
          {nav.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="group/link relative whitespace-nowrap px-3.5 py-3 font-display text-[18px] uppercase tracking-[0.04em] text-inherit no-underline opacity-90 transition-opacity hover:opacity-100 max-[1399px]:px-2.5 max-[1399px]:text-[16px]"
            >
              {item.label}
              <span className="absolute inset-x-4 bottom-2 h-px origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/link:scale-x-100" />
            </a>
          ))}
          <ThemeToggle className="ml-2" />
          <Button href="/#trial" variant="outline" className="ml-3 !text-inherit max-[1279px]:hidden">
            Free 3-day pass
          </Button>
          <Button href="/#pricing" variant="join" className="ml-3">
            Join for $1
          </Button>
        </nav>

        <div className="hidden items-center gap-2 group-data-[tight=true]/bar:flex max-[1099px]:flex">
          <ThemeToggle />
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          className={`flex h-12 w-12 items-center justify-center transition-colors duration-200 ${
            open ? 'bg-blue' : 'bg-current/10'
          }`}
        >
          <span className="flex flex-col items-center gap-[7px]">
            <span className={`h-[2px] w-7 transition-transform duration-300 ${open ? 'translate-y-[4.5px] rotate-45 bg-on-blue' : 'bg-current'}`} />
            <span className={`h-[2px] transition-all duration-300 ${open ? 'w-7 -translate-y-[4.5px] -rotate-45 bg-on-blue' : 'w-5 bg-current'}`} />
          </span>
        </button>
        </div>
      </div>

      <div
        data-menu-open={open ? '' : undefined}
        className={`absolute inset-x-6 top-[80px] hidden max-h-[calc(100svh-100px)] overflow-y-auto border border-line bg-elev p-8 text-fg transition-all duration-300 group-data-[tight=true]/bar:block max-[1099px]:block max-[479px]:inset-x-4 max-[479px]:p-6 ${
          open ? 'pointer-events-auto translate-y-0 opacity-100' : 'pointer-events-none -translate-y-3 opacity-0'
        }`}
      >
        {nav.map((item) => (
          <a
            key={item.href}
            href={item.href}
            onClick={() => setOpen(false)}
            className="block border-b border-line py-5 font-display text-2xl uppercase text-fg no-underline"
          >
            {item.label}
          </a>
        ))}
        <div className="mt-8 flex flex-col gap-3">
          <Button href="/#pricing" variant="join" onClick={() => setOpen(false)}>
            Join for $1
          </Button>
          <Button href="/#trial" variant="outline" onClick={() => setOpen(false)}>
            Free 3-day pass
          </Button>
        </div>
      </div>
    </header>
  );
}
