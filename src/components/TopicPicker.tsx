'use client';
import { useState } from 'react';
import { Button, Chip, TextField } from '@/components/ui';
import { PRESET_TOPICS, normalizeTopic, topicLabel } from '@/lib/game/comfort-filters';
import { ADULT_TOPIC } from '@/lib/adult';

/** Picks topics to leave out. Used for your own list in Settings and for the whole table while setting up a game (D100). */
export function TopicPicker({ value, onChange }: { value: string[]; onChange: (next: string[]) => void }) {
  const [word, setWord] = useState('');
  const custom = value.filter((t) => !(PRESET_TOPICS as readonly string[]).includes(t) && t !== ADULT_TOPIC);
  const toggle = (t: string) => onChange(value.includes(t) ? value.filter((x) => x !== t) : [...value, t]);
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {PRESET_TOPICS.map((t) => <Chip key={t} selected={value.includes(t)} onClick={() => toggle(t)}>{topicLabel(t)}</Chip>)}
        {custom.map((t) => <Chip key={t} selected onClick={() => toggle(t)}>{t}</Chip>)}
      </div>
      <form className="mt-3 flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); const w = normalizeTopic(word); if (w && !value.includes(w)) onChange([...value, w]); setWord(''); }}>
        <div className="min-w-0 flex-1"><TextField label="Add a word" value={word} maxLength={20} onChange={(e) => setWord(e.target.value)} /></div>
        <Button type="submit" variant="secondary" disabled={!word.trim()}>Add</Button>
      </form>
    </>
  );
}
