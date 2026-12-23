import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushOutbox, putInOutbox, readOutbox, type Note } from '../outbox';

const store = new Map<string, string>();
vi.stubGlobal('window', { localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); } } });
const like = (id: string, on = true, who = 'u1'): Note => ({ t: 'mark', table: 'saved_cards', id, on, who });
beforeEach(() => store.clear());

describe('outbox: what waits for internet', () => {
  it('keeps only the last choice for a card', () => {
    putInOutbox(like('a')); putInOutbox(like('b')); putInOutbox(like('a', false));
    expect(readOutbox()).toEqual([like('b'), like('a', false)]);
  });
  it('sends in order and empties', async () => {
    putInOutbox(like('a')); putInOutbox({ t: 'game', what: 'finish', cards: 12, who: 'u1' });
    const sent: Note[] = [];
    await flushOutbox('u1', async (n) => { sent.push(n); return true; });
    expect(sent.map((n) => n.t)).toEqual(['mark', 'game']);
    expect(readOutbox()).toEqual([]);
  });
  it('stops at the first failure and keeps the rest', async () => {
    putInOutbox(like('a')); putInOutbox(like('b')); putInOutbox(like('c'));
    const send = vi.fn(async (n: Note) => n.t === 'mark' && n.id === 'a');
    await flushOutbox('u1', send);
    expect(send).toHaveBeenCalledTimes(2);
    expect(readOutbox()).toEqual([like('b'), like('c')]);
  });
  it('never sends the notes of another account', async () => {
    putInOutbox(like('a', true, 'u2'));
    const send = vi.fn(async () => true);
    await flushOutbox('u1', send);
    expect(send).not.toHaveBeenCalled();
    expect(readOutbox()).toHaveLength(1);
  });
  it('keeps a note added while sending', async () => {
    putInOutbox(like('a'));
    await flushOutbox('u1', async () => { putInOutbox(like('z')); return true; });
    expect(readOutbox()).toEqual([like('z')]);
  });
});
