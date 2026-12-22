'use client';

import { useEffect } from 'react';

type Ev = { type: string; path: string; device: string; referrer?: string; x?: number; y?: number; target?: string; value?: number };

/** Send a custom event from anywhere: track('popup_open', 'premier'). */
export function track(type: string, target?: string) {
  window.dispatchEvent(new CustomEvent('gf-track', { detail: { type, target } }));
}

/**
 * First-party, cookieless analytics. Nothing is stored in the browser and no IP address is kept.
 * Honours Do Not Track and Global Privacy Control, and stays off inside the admin panel and its heatmap preview.
 */
export function Tracker() {
  useEffect(() => {
    const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
    const path = location.pathname;
    if (path.startsWith('/admin') || location.search.includes('heatmap=1') || nav.doNotTrack === '1' || nav.globalPrivacyControl) return;

    const device = window.innerWidth < 992 ? 'mobile' : 'desktop';
    const queue: Ev[] = [];
    let maxScroll = 0;
    const flush = () => {
      if (!queue.length) return;
      const body = JSON.stringify({ events: queue.splice(0) });
      if (!navigator.sendBeacon?.('/api/track', new Blob([body], { type: 'application/json' }))) {
        fetch('/api/track', { method: 'POST', body, headers: { 'Content-Type': 'application/json' }, keepalive: true }).catch(() => {});
      }
    };
    const push = (e: Omit<Ev, 'path' | 'device'>) => queue.push({ ...e, path, device });

    let referrer = '';
    try {
      const host = document.referrer ? new URL(document.referrer).hostname : '';
      if (host && host !== location.hostname) referrer = host.replace(/^www\./, '');
    } catch {}
    push({ type: 'pageview', referrer });
    flush();

    const onClick = (e: MouseEvent) => {
      const doc = document.documentElement;
      const el = (e.target as HTMLElement).closest<HTMLElement>('a,button,[data-track]');
      push({
        type: 'click',
        x: e.pageX / doc.scrollWidth,
        y: e.pageY / doc.scrollHeight,
        target: el ? (el.dataset.track || el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 60) : undefined,
      });
    };
    const onScroll = () => {
      const doc = document.documentElement;
      maxScroll = Math.max(maxScroll, Math.round(((window.scrollY + window.innerHeight) / doc.scrollHeight) * 100));
    };
    const onCustom = (e: Event) => {
      push((e as CustomEvent).detail);
      flush();
    };
    const onHide = () => {
      if (maxScroll) push({ type: 'scroll', value: Math.min(100, maxScroll) });
      maxScroll = 0;
      flush();
    };
    onScroll();
    document.addEventListener('click', onClick, true);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('gf-track', onCustom);
    window.addEventListener('pagehide', onHide);
    const timer = window.setInterval(flush, 5000);
    return () => {
      onHide();
      document.removeEventListener('click', onClick, true);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('gf-track', onCustom);
      window.removeEventListener('pagehide', onHide);
      window.clearInterval(timer);
    };
  }, []);
  return null;
}
