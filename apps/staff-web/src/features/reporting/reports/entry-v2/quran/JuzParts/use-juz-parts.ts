import { fillSlots } from '@ab/client-core';
import type { Grade } from '@ab/catalog';
import { addJuzParts, juzPartsLeft, juzPartsOf, MAX_JUZ_PARTS } from '@ab/shared';
import { useState } from 'react';
import { t } from '@ab/web-kit';
import type { JuzPartsProps } from './JuzParts.types';
import { dropJuzAt, gradeJuzAt } from './juz-parts.helpers';

export function useJuzParts({ kind, content, setContent }: Omit<JuzPartsProps, 'name'>) {
  const v2 = t.reports.v2;
  const [picking, setPicking] = useState(false);
  const add = (juz: number[]) => {
    setContent((c) => addJuzParts(c, { kind, juz }));
    setPicking(false);
  };
  return {
    v2,
    parts: juzPartsOf(content, kind),
    full: juzPartsLeft(content) === 0,
    fullText: fillSlots(v2.juzFull, { max: MAX_JUZ_PARTS }),
    picking,
    open: () => setPicking(true),
    close: () => setPicking(false),
    add,
    grade: (index: number, grade: Grade) => setContent(gradeJuzAt(index, grade)),
    remove: (index: number) => setContent(dropJuzAt(index)),
  };
}
