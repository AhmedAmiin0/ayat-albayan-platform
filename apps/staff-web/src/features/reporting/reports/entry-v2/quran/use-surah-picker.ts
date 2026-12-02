import type { SurahRange } from '@ab/shared';
import { useState } from 'react';
import {
  clampRange,
  pickedRanges,
  rangeAfterPick,
  toggleSurah,
  type PickTarget,
} from './picker-state';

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
    setAfter(null);
    setPicked(next);
    setRange((r) => rangeAfterPick(r, next));
  };
  const narrow = (change: { from?: number; to?: number }) =>
    setRange((r) => (r ? clampRange(r, change) : r));
  const ranges = () => pickedRanges(picked, range);
  return { query, setQuery, range, picked, after, pick, narrow, ranges };
}
