/** Parts of the app that are built but hidden. Nothing is deleted, so turning one on brings it back. */

/**
 * Online rooms, watching from another phone, and friends (hidden in D100, and closed on the server in migration 047, so
 * its room functions must be opened again before this is switched on). Every game runs on one phone while this is off.
 */
export const ROOMS_ON: boolean = false;
