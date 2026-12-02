import { fillSlots, rangeSummary } from '@ab/client-core';
import { t } from '@ab/mobile-kit';
import { rangeOf, type PickerDraft, type PickerStart } from './picker-state';

/** The range's size and place, plus «starts after the last saved ayah» while it still does. */
export function summaryLine(opts: {
  draft: PickerDraft;
  start: PickerStart;
  several: boolean;
}): string | null {
  const { draft, start, several } = opts;
  const v2 = t.reports.v2;
  const range = rangeOf(draft);
  if (!range || several) return null;
  const base = rangeSummary(range, { ayahs: v2.ayahs, summary: v2.picker.summary });
  const follows = start.afterAyah !== null && draft.surah === start.draft.surah;
  return follows ? `${base} ${fillSlots(v2.picker.afterLast, { ayah: start.afterAyah ?? '' })}` : base;
}
