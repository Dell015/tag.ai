const dev = process.env.NODE_ENV !== 'production';
// The sign in check from Cloudflare is only allowed in once its key is set (docs/AUTH_SETUP.md).
const captcha = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ? ' https://challenges.cloudflare.com' : '';

// Content Security Policy: only this site and the player's own Supabase project may load or be called.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${captcha}${dev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.supabase.co",
  "font-src 'self' data:",
  `connect-src 'self' https://*.supabase.co wss://*.supabase.co${dev ? ' ws://localhost:* http://localhost:* http://127.0.0.1:*' : ''}`,
  "media-src 'self' blob:",
  `frame-src ${captcha || "'none'"}`.replace('  ', ' '),
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(dev ? [] : ['upgrade-insecure-requests']),
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(self), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
  { key: 'X-DNS-Prefetch-Control', value: 'off' },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  // One name per release: the service worker and the error log use it.
  env: { NEXT_PUBLIC_BUILD: (process.env.VERCEL_GIT_COMMIT_SHA ?? '').slice(0, 7) || Date.now().toString(36) },
  poweredByHeader: false,
  // Pages carry no data of their own (it lives on the phone), so a page loaded ahead stays good for half an hour. The default is 5 minutes.
  experimental: { staleTimes: { static: 1800 } },
  reactStrictMode: true,
  // Addresses from older versions, so saved links still open something.
  async redirects() {
    const home = ['/library', '/library/:path*', '/decks', '/talk', '/talk/:path*'].map((source) => ({ source, destination: '/', permanent: true }));
    return [...home, { source: '/profile', destination: '/me', permanent: true }, { source: '/saved', destination: '/stacks/liked', permanent: true }, { source: '/me/saved', destination: '/stacks/liked', permanent: true }];
  },
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' }] },
    ];
  },
};

export default nextConfig;
