/** The address in NEXT_PUBLIC_APP_URL without a slash at the end, so "/help" added to it never becomes "//help". */
export const cleanAddress = (value: string | undefined): string => (value ?? '').trim().replace(/\/+$/, '');

/** The app's own address, for search engines and link previews. */
export const SITE_URL = cleanAddress(process.env.NEXT_PUBLIC_APP_URL) || 'http://localhost:3000';

/** The public address people should open when you share a link. Set NEXT_PUBLIC_APP_URL (for example https://tag-ai-omega.vercel.app) so links never say localhost. */
export function appOrigin(): string {
  const set = cleanAddress(process.env.NEXT_PUBLIC_APP_URL);
  if (set && !/localhost|127\.0\.0\.1/.test(set)) return set;
  return typeof window === 'undefined' ? '' : window.location.origin;
}
