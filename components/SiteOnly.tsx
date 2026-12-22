'use client';

import { usePathname } from 'next/navigation';

/** The marketing chrome (navbar, footer, smooth scroll, sticky bar) stays out of the admin panel. */
export function SiteOnly({ children }: { children: React.ReactNode }) {
  return usePathname().startsWith('/admin') ? null : <>{children}</>;
}
