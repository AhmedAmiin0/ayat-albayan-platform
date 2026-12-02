import type { SurahRange } from '@ab/shared';
import { useState } from 'react';
import { clampRange, pickedRanges, surahStart, toggleSurah, type PickTarget } from './picker-state';

/** The picker's state: one surah and its range, or with `multi` several ticked surahs. */
export function useSurahPicker(opts: { target: PickTarget; multi: boolean }) {
  const { target, multi } = opts;
  const [query, setQuery] = useState('');
  const [range, setRange] = useState<SurahRange | null>(target.start);
  const [picked, setPicked] = useState<number[]>(target.start ? [target.start.surah] : []);
  const [after, setAfter] = useState(target.after);
  const pick = (surah: number) => {
    if (!multi && picked[0] === surah) return;
    const next = multi ? toggleSurah(picked, surah) : [surah];
    const [only] = next;
    setAfter(null);
    setPicked(next);
    if (next.length === 1 && only !== undefined) setRange((r) => surahStart(r, only));
    if (next.length === 0) setRange(null);
  };
  const narrow = (change: { from?: number; to?: number }) =>
    setRange((r) => (r ? clampRange(r, change) : r));
  return { query, setQuery, range, picked, after, pick, narrow, ranges: () => pickedRanges(picked, range) };
}
