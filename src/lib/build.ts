/** The release this phone is running: the first 7 letters of the commit on Vercel, or the build time elsewhere. */
export const BUILD = process.env.NEXT_PUBLIC_BUILD || 'dev';
