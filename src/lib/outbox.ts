/**
 * Small notes for the server that could not be sent, because the phone had no internet: liked and trashed cards,
 * and "a game started" style counts. They wait on this phone and go out the next time the account loads.
 */
export type Note =
  | { t: 'mark'; table: 'saved_cards' | 'trashed_cards'; id: string; on: boolean; who: string }
  | { t: 'game'; what: GameMoment; cards: number; who: string };

/** The four moments of a game that are counted. No names, cards or answers go along. */
export type GameMoment = 'start' | 'finish' | 'quit';

const KEY = 'tagai-outbox';
const MAX = 200;

export function readOutbox(): Note[] {
  try {
    const v: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? (v as Note[]) : [];
  } catch { return []; }
}

function write(list: Note[]) {
  try {
    if (list.length === 0) window.localStorage.removeItem(KEY);
    else window.localStorage.setItem(KEY, JSON.stringify(list.slice(-MAX)));
  } catch { /* storage full or blocked: the note is lost, the game is not */ }
}

const sameMark = (a: Note, b: Note) => a.t === 'mark' && b.t === 'mark' && a.table === b.table && a.id === b.id && a.who === b.who;

/** Keeps a note for later. Liking and unliking the same card offline leaves only the last choice. */
export function putInOutbox(note: Note): void {
  write([...readOutbox().filter((n) => !sameMark(n, note)), note]);
}

/**
 * Sends everything that waited, oldest first, for this player only. `send` answers false when the server could not be
 * reached: that note and the ones after it stay. Notes of another account on this phone stay too.
 */
export async function flushOutbox(who: string, send: (note: Note) => Promise<boolean>): Promise<void> {
  const list = readOutbox();
  if (list.length === 0) return;
  const kept: Note[] = [];
  let down = false;
  for (const n of list) {
    if (n.who !== who || down) { kept.push(n); continue; }
    if (!(await send(n))) { down = true; kept.push(n); }
  }
  // Anything added while sending is newer than what was read above, so it is kept as well.
  const added = readOutbox().filter((n) => !list.some((o) => JSON.stringify(o) === JSON.stringify(n)));
  write([...kept, ...added]);
}
