import type { SurahRange } from '@ab/shared';
import { useState } from 'react';
import {
  clampRange,
  overCap,
  pickedRanges,
  rangeAfterPick,
  toggleSurah,
  type PickTarget,
} from './picker-state';

/** The picker's state: the ticked surahs, and the range while exactly one is ticked. */
export function useSurahPicker(opts: { target: PickTarget; room: number }) {
  const { target, room } = opts;
  const [query, setQuery] = useState('');
  const [range, setRange] = useState<SurahRange | null>(target.start);
  const [picked, setPicked] = useState<number[]>(target.start ? [target.start.surah] : []);
  const [after, setAfter] = useState(target.after);
  const pick = (surah: number) => {
    const next = toggleSurah(picked, surah);
    setAfter(null);
    setPicked(next);
    setRange((r) => rangeAfterPick(r, next));
  };
  const narrow = (change: { from?: number; to?: number }) =>
    setRange((r) => (r ? clampRange(r, change) : r));
  const ranges = () => pickedRanges(picked, range);
  const fits = overCap(picked.length, room);
  return { query, setQuery, range, picked, after, pick, narrow, ranges, fits };
}
