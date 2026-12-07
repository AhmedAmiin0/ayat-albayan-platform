import { fillSlots } from '@ab/client-core';
import { juzPartsLeft } from '@ab/shared';
import { useState } from 'react';
import { t } from '@ab/web-kit';
import { overCap } from '@/features/reporting/reports/entry-v2/quran/picker-state';
import type { JuzPickerProps } from './JuzPicker.types';
import { juzChoices, toggleJuz } from './juz-picker.helpers';

export function useJuzPicker({ kind, content }: Pick<JuzPickerProps, 'kind' | 'content'>) {
  const v2 = t.reports.v2;
  const p = v2.picker;
  const [picked, setPicked] = useState<number[]>([]);
  const fits = overCap(picked.length, juzPartsLeft(content));
  return {
    p,
    title: `${p.juzTitle} · ${v2.segment[kind]}`,
    choices: juzChoices(content, { kind, picked }),
    picked,
    none: picked.length === 0,
    toggle: (juz: number) => setPicked((list) => toggleJuz(list, juz)),
    count: fillSlots(p.juzSelectedCount, { n: picked.length }),
    warning: fits === null ? null : fillSlots(p.overCap, { left: fits }),
  };
}
