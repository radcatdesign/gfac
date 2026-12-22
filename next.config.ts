import type { NextConfig } from 'next';

// The site runs on Vercel with server routes (leads, tracking, schedule, admin), so it is no longer a static export.
const nextConfig: NextConfig = {
  images: { unoptimized: true },
  serverExternalPackages: ['@electric-sql/pglite'],
};

export default nextConfig;
