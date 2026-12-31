import type { NextConfig } from 'next';

// The site runs on Vercel with server routes (leads, tracking, schedule, admin), so it is no longer a static export.
const nextConfig: NextConfig = {
  images: { unoptimized: true },
  serverExternalPackages: ['@electric-sql/pglite'],
  // Addresses from the old WordPress site, pointed at the matching place here so old links and search results keep working.
  async redirects() {
    const moved: [string, string][] = [
      ['/contact-us', '/contact'],
      ['/trial-pass', '/#trial'],
      ['/indianapolis', '/#amenities'],
      ['/group-fitness', '/#classes'],
      ['/personal-training', '/#training'],
      ['/personal-training-signup', '/#training'],
      ['/indianapolis-class-schedule', '/schedule'],
      ['/join-now', '/#pricing'],
      ['/indianapolis-2', '/#pricing'],
    ];
    return moved.map(([source, destination]) => ({ source, destination, permanent: false }));
  },
};

export default nextConfig;
