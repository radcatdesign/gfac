'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MapPin, Phone } from 'lucide-react';
import { images, links, nav, site } from '@/lib/site';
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

/** The photo that sits beside each menu link. */
const PREVIEW: Record<string, string> = {
  '/#amenities': images.club,
  '/#classes': '/photos/class-zumba.webp',
  '/#training': images.hero,
  '/#results': '/photos/class-full-body-blast.webp',
  '/#pricing': '/photos/class-yoga.webp',
  [links.schedule]: '/photos/class-silversneakers.webp',
};
// The class schedule has its own spot in the bar on wide screens, so it goes last in the menu and only shows on smaller ones.
const MENU = [...nav.filter((item) => item.href !== links.schedule), ...nav.filter((item) => item.href === links.schedule)];
const MORE = [
  { label: 'Contact us', href: links.contact },
  { label: 'Careers', href: links.careers },
  { label: 'Blog', href: links.blog },
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState(MENU[0].href);
  const [tight, setTight] = useState(false);
  // Only the home page opens on a dark photo. Everywhere else the bar sits on the page colour from the start.
  const overHero = usePathname() === '/';
  const openRef = useRef(false);
  const barRef = useRef<HTMLElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  // Safety net: whatever the screen, zoom or browser text size, if the bar's links and buttons do not fit inside
  // the page margins they move into the menu instead of running past them.
  useEffect(() => {
    const bar = barRef.current;
    const row = rowRef.current;
    if (!bar || !row) return;
    const fit = () => {
      bar.dataset.tight = 'false';
      const short = row.scrollWidth > row.clientWidth + 1;
      bar.dataset.tight = short ? 'true' : 'false';
      setTight(short);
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

  // Open and close: the panel wipes down from the top, then the links rise into place one after another.
  useEffect(() => {
    const menu = menuRef.current;
    if (!menu) return;
    const lines = menu.querySelectorAll('[data-menu-line]');
    const extras = menu.querySelectorAll('[data-menu-fade]');
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const page = document.querySelectorAll<HTMLElement>('main, footer');
    gsap.killTweensOf([menu, ...lines, ...extras]);
    if (open) {
      wasOpen.current = true;
      page.forEach((el) => (el.inert = true));
      gsap.set(menu, { visibility: 'visible' });
      gsap.fromTo(menu, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: still ? 0 : 0.75, ease: 'power4.inOut' });
      gsap.fromTo(lines, { yPercent: 115 }, { yPercent: 0, duration: still ? 0 : 0.9, ease: 'power4.out', stagger: still ? 0 : 0.07, delay: still ? 0 : 0.3 });
      gsap.fromTo(extras, { opacity: 0, y: still ? 0 : 18 }, { opacity: 1, y: 0, duration: still ? 0 : 0.6, ease: 'power2.out', stagger: still ? 0 : 0.06, delay: still ? 0 : 0.55 });
      menu.querySelector<HTMLElement>('a')?.focus({ preventScroll: true });
    } else {
      page.forEach((el) => (el.inert = false));
      gsap.to(menu, { clipPath: 'inset(0% 0% 100% 0%)', duration: still ? 0 : 0.55, ease: 'power3.inOut', onComplete: () => gsap.set(menu, { visibility: 'hidden' }) });
      if (wasOpen.current) toggleRef.current?.focus({ preventScroll: true });
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    if (open) document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const close = () => setOpen(false);
  // In the bar: hidden on small screens, and whenever the fit check says there is no room.
  const inBar = 'group-data-[tight=true]/bar:hidden';

  return (
    <>
      <header
        ref={barRef}
        data-scrolled="false"
        data-open={open}
        className={`group/bar fixed inset-x-0 top-0 z-50 h-[88px] border-b ${overHero ? 'text-on-media data-[scrolled=true]:text-fg' : 'text-fg'} border-transparent transition-[background-color,border-color,height,color] duration-500 data-[scrolled=true]:h-[72px] data-[scrolled=true]:border-line data-[scrolled=true]:bg-ink/95 data-[scrolled=true]:backdrop-blur-xl data-[open=true]:!border-transparent data-[open=true]:!bg-transparent data-[open=true]:!text-on-media data-[open=true]:!backdrop-blur-none max-[767px]:h-[72px]`}
      >
        <div ref={rowRef} className="container-site flex h-full items-center justify-between gap-6">
          <Logo />

          <div className="flex items-center gap-3 max-[639px]:gap-2">
            <a
              href={links.schedule}
              className={`group/link relative mr-2 whitespace-nowrap px-2 py-3 font-display text-[18px] uppercase tracking-[0.04em] text-inherit no-underline opacity-90 transition-opacity hover:opacity-100 max-[1099px]:hidden ${inBar}`}
            >
              Class schedule
              <span className="absolute inset-x-2 bottom-2 h-px origin-left scale-x-0 bg-current transition-transform duration-300 group-hover/link:scale-x-100" />
            </a>
            <ThemeToggle />
            <Button href="/#trial" variant="outline" className={`!text-inherit max-[899px]:hidden ${inBar}`}>
              Free 3-day pass
            </Button>
            <Button href="/#pricing" variant="join" className={`max-[639px]:hidden ${inBar}`}>
              Join for $1
            </Button>
            <button
              ref={toggleRef}
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-label={open ? 'Close menu' : 'Open menu'}
              aria-expanded={open}
              aria-controls="site-menu"
              className={`group/toggle flex h-12 items-center gap-3 px-4 transition-colors duration-300 max-[639px]:w-12 max-[639px]:justify-center max-[639px]:px-0 ${
                open ? 'bg-blue text-on-blue' : 'bg-current/10 hover:bg-current/20'
              }`}
            >
              <span className="font-display text-[18px] uppercase tracking-[0.06em] max-[639px]:hidden">{open ? 'Close' : 'Menu'}</span>
              <span className="flex w-7 flex-col items-end gap-[7px]">
                <span className={`h-[2px] w-7 bg-current transition-transform duration-300 ${open ? 'translate-y-[4.5px] rotate-45' : ''}`} />
                <span className={`h-[2px] bg-current transition-all duration-300 ${open ? 'w-7 -translate-y-[4.5px] -rotate-45' : 'w-5 group-hover/toggle:w-7'}`} />
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* The menu itself: a full-screen navy panel under the bar. */}
      <div
        ref={menuRef}
        id="site-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        inert={!open}
        data-theme="dark"
        data-lenis-prevent
        style={{ visibility: 'hidden', clipPath: 'inset(0% 0% 100% 0%)' }}
        className="group/menu fixed inset-0 z-[45] overflow-y-auto overscroll-contain bg-navy text-fg"
      >
        <div className="container-site grid min-h-full grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] gap-16 pb-12 pt-[128px] max-[1099px]:grid-cols-1 max-[1099px]:gap-10 max-[767px]:pt-[100px]">
          <nav aria-label="Main" className="flex flex-col justify-center">
            <ul className="group/list m-0 flex list-none flex-col p-0">
              {MENU.map((item, i) => (
                <li key={item.href} className={`border-b border-line ${item.href === links.schedule && !tight ? 'min-[1100px]:hidden' : ''}`}>
                  <a
                    href={item.href}
                    onClick={close}
                    onMouseEnter={() => setPreview(item.href)}
                    onFocus={() => setPreview(item.href)}
                    className="group/item block overflow-hidden py-[clamp(8px,1.4vh,18px)] text-fg no-underline transition-opacity duration-300 group-hover/list:opacity-40 hover:!opacity-100 focus-visible:!opacity-100"
                  >
                    <span data-menu-line className="flex items-baseline gap-6 max-[767px]:gap-4">
                      <span className="w-8 font-display text-sm tracking-[0.2em] text-mist">{String(i + 1).padStart(2, '0')}</span>
                      <span className="whitespace-nowrap font-display text-[clamp(30px,min(8.2vh,10.5vw),96px)] font-semibold uppercase leading-[1.02] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/item:translate-x-4 group-focus-visible/item:translate-x-4">
                        {item.label}
                      </span>
                      <span aria-hidden className="font-display text-[clamp(30px,min(8.2vh,10.5vw),96px)] font-semibold leading-[1.02] text-leaf opacity-0 max-[767px]:hidden transition-all duration-500 group-hover/item:translate-x-4 group-hover/item:opacity-100 group-focus-visible/item:opacity-100">
                        /
                      </span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
            {/* Shown only where the bar had no room for them. */}
            <div data-menu-fade className={`mt-8 flex flex-col gap-3 ${tight ? '' : 'min-[640px]:hidden'}`}>
              <Button href="/#pricing" variant="join" onClick={close}>Join for $1</Button>
            </div>
            <div data-menu-fade className={`mt-3 flex flex-col gap-3 ${tight ? '' : 'min-[900px]:hidden'}`}>
              <Button href="/#trial" variant="outline" onClick={close}>Free 3-day pass</Button>
            </div>
          </nav>

          <div className="flex flex-col justify-center gap-10 max-[1099px]:justify-start">
            <div data-menu-fade className="relative aspect-[16/10] max-h-[40vh] w-full overflow-hidden bg-ink max-[1099px]:hidden">
              {MENU.map((item) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={item.href}
                  src={PREVIEW[item.href]}
                  alt=""
                  loading="lazy"
                  className={`absolute inset-0 h-full w-full object-cover object-[50%_25%] transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${preview === item.href ? 'scale-100 opacity-100' : 'scale-105 opacity-0'}`}
                />
              ))}
              <div className="absolute inset-0 bg-[linear-gradient(#0a243900_55%,#0a2439cc)]" />
            </div>
            <div className="grid grid-cols-2 gap-8 max-[479px]:grid-cols-1">
              <div data-menu-fade className="flex flex-col items-start gap-3">
                <div className="text-xs uppercase tracking-[0.18em] text-mist">Visit</div>
                <a href={site.mapHref} target="_blank" rel="noopener noreferrer" onClick={close} className="flex items-start gap-3 text-lg text-fg no-underline hover:text-leaf">
                  <MapPin aria-hidden className="mt-1 h-5 w-5 shrink-0" strokeWidth={1.5} />
                  <span>{site.address.street}<br />{site.address.cityLine}</span>
                </a>
                <a href={site.phoneHref} onClick={close} className="flex items-center gap-3 text-lg text-fg no-underline hover:text-leaf">
                  <Phone aria-hidden className="h-5 w-5 shrink-0" strokeWidth={1.5} />
                  {site.phone}
                </a>
              </div>
              <div data-menu-fade className="flex flex-col items-start gap-3">
                <div className="text-xs uppercase tracking-[0.18em] text-mist">More</div>
                {MORE.map((item) => (
                  <a key={item.href} href={item.href} onClick={close} className="text-lg text-fg no-underline hover:text-leaf">{item.label}</a>
                ))}
                <div className="mt-2 flex gap-5 text-sm uppercase tracking-[0.14em]">
                  <a href={site.social.facebook} target="_blank" rel="noopener noreferrer" className="text-mist no-underline hover:text-leaf">Facebook</a>
                  <a href={site.social.instagram} target="_blank" rel="noopener noreferrer" className="text-mist no-underline hover:text-leaf">Instagram</a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
