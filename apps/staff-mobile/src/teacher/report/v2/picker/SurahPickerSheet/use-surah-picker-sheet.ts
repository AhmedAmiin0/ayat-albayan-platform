import type { SurahRange } from '@ab/shared';
import { fillSlots } from '@ab/client-core';
import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import {
  applyTyped,
  draftAfterToggle,
  pickedRanges,
  pickSurah,
  toggleSurah,
  type PendingText,
} from '@/teacher/report/v2/picker/picker-state';
import { summaryLine } from '@/teacher/report/v2/picker/picker-summary';
import type { SurahPickerSheetProps } from './SurahPickerSheet.types';

/** The sheet's state: one surah (steppers) or, with `multi`, several ticked ones. */
export function useSurahPickerSheet(opts: Pick<SurahPickerSheetProps, 'start' | 'multi'>) {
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
  const summary = summaryLine({ draft, start, several: picked.length > 1 });
  const picker = t.reports.v2.picker;
  const count = fillSlots(picker.selectedCount, { n: picked.length });
  const state = { query, setQuery, draft, setDraft, setTyped, picked, pick, ranges, summary };
  return { ...state, picker, count };
}
