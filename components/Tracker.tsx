'use client';

import { useEffect } from 'react';

type Ev = { type: string; path: string; device: string; campaign?: string; referrer?: string; x?: number; y?: number; target?: string; value?: number };

const tag = (v: string | null) => (v || '').toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
const tracking = () => {
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  return !(nav.doNotTrack === '1' || nav.globalPrivacyControl);
};

/**
 * The campaign a visitor arrived from (utm_campaign in the link). It is kept for this browser tab only,
 * so a signup two pages later still counts toward the campaign. It is a label for the link, never the person.
 */
export function currentCampaign() {
  try {
    if (!tracking()) return '';
    const fromLink = tag(new URLSearchParams(location.search).get('utm_campaign'));
    if (fromLink) sessionStorage.setItem('gf-campaign', fromLink);
    return fromLink || sessionStorage.getItem('gf-campaign') || '';
  } catch {
    return '';
  }
}

/** Send a custom event from anywhere: track('popup_open', 'premier'). */
export function track(type: string, target?: string) {
  window.dispatchEvent(new CustomEvent('gf-track', { detail: { type, target } }));
}

/**
 * First-party, cookieless analytics. No IP address is kept, and the only thing held in the browser is the
 * campaign label of the link someone arrived on, for that tab.
 * Honours Do Not Track and Global Privacy Control, and stays off inside the admin panel and its heatmap preview.
 */
export function Tracker() {
  useEffect(() => {
    const path = location.pathname;
    if (path.startsWith('/admin') || location.search.includes('heatmap=1') || !tracking()) return;
    const campaign = currentCampaign() || undefined;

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
    const push = (e: Omit<Ev, 'path' | 'device' | 'campaign'>) => queue.push({ ...e, path, device, campaign });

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
