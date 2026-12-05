import { fillSlots } from '@ab/client-core';
import { JUZ_NAMES } from '@ab/shared';
import { t } from '@ab/mobile-kit';
import type { JuzRowView } from './JuzRow';

/** The 30 juz as picker rows; one already on the track shows ticked, with the on-track tag. */
export function juzRows(opts: {
  taken: readonly number[];
  picked: readonly number[];
}): JuzRowView[] {
  const picker = t.reports.v2.picker;
  return JUZ_NAMES.map((name, i) => {
    const juz = i + 1;
    const taken = opts.taken.includes(juz);
    const item = fillSlots(picker.juzItem, { juz });
    const tag = taken ? [picker.onTrack] : [];
    const checked = taken || opts.picked.includes(juz);
    return { juz, item, name, taken, checked, label: [item, name, ...tag].join(' · ') };
  });
}
