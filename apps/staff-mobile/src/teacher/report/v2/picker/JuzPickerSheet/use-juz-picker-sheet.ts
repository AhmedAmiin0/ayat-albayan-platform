import { fillSlots } from '@ab/client-core';
import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import { overCap } from '@/teacher/report/v2/picker/pick-cap';
import { togglePicked } from '@/teacher/report/v2/picker/picker-state';
import type { JuzPickerSheetProps } from './JuzPickerSheet.types';
import { juzRows } from './juz-picker.helpers';

export function useJuzPickerSheet({ taken, room }: Pick<JuzPickerSheetProps, 'taken' | 'room'>) {
  const [picked, setPicked] = useState<number[]>([]);
  const picker = t.reports.v2.picker;
  const fits = overCap({ picked: picked.length, room });
  return {
    picker,
    picked,
    rows: juzRows({ taken, picked }),
    pick: (juz: number) => setPicked((now) => togglePicked(now, juz)),
    count: picked.length > 0 ? fillSlots(picker.juzSelectedCount, { n: picked.length }) : null,
    over: fits === null ? null : fillSlots(picker.overCap, { left: fits }),
  };
}
