import type { SurahRange } from '@ab/shared';
import { useState } from 'react';
import {
  applyTyped,
  draftAfterToggle,
  pickedRanges,
  pickSurah,
  toggleSurah,
  type PendingText,
  type PickerStart,
} from './picker-state';

/** The sheet's state: one surah (steppers) or, with `multi`, several ticked ones. */
export function useSurahPicker(opts: { start: PickerStart; multi: boolean }) {
  const { start, multi } = opts;
  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState(start.draft);
  const [picked, setPicked] = useState<number[]>(
    start.draft.surah === null ? [] : [start.draft.surah],
  );
  const [typed, setTyped] = useState<PendingText>({});
  // A new surah drops digits typed for the old one, so done writes the range the sheet shows.
  const pick = (surah: number) => {
    setTyped({});
    const next = multi ? toggleSurah(picked, surah) : [surah];
    setPicked(next);
    setDraft((d) => (multi ? draftAfterToggle(d, next) : pickSurah(d, surah)));
  };
  const ranges = (): SurahRange[] => pickedRanges(picked, applyTyped(draft, typed));
  return { query, setQuery, draft, setDraft, setTyped, picked, pick, ranges };
}
