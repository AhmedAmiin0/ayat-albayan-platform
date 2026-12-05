import { fillSlots } from '@ab/client-core';
import { addJuzParts, juzPartsLeft, MAX_JUZ_PARTS, withJuzPart } from '@ab/shared';
import type { Grade } from '@ab/catalog';
import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import type { JuzPartsProps, JuzPartView } from './JuzParts.types';
import { juzPartViews } from './juz-parts.helpers';

export function useJuzParts({ s, kind }: JuzPartsProps) {
  const [picking, setPicking] = useState(false);
  const v2 = t.reports.v2;
  const { content } = s.values;
  const views = juzPartViews(content, kind);
  const left = juzPartsLeft(content);
  const editable = !s.locked;
  const close = () => setPicking(false);
  return {
    v2,
    views,
    picking,
    canAdd: editable && left > 0,
    full: editable && left === 0 ? fillSlots(v2.juzFull, { max: MAX_JUZ_PARTS }) : null,
    open: () => setPicking(true),
    grade: (view: JuzPartView, grade: Grade) =>
      s.edit((c) => withJuzPart(c, { index: view.index, part: { ...view.part, grade } })),
    remove: (view: JuzPartView) => s.edit((c) => withJuzPart(c, { index: view.index, part: null })),
    sheet: {
      title: `${v2.picker.juzTitle} · ${v2.segment[kind]}`,
      taken: views.map((v) => v.part.juz),
      room: left,
      onCancel: close,
      onDone: (juz: number[]) => {
        s.edit((c) => addJuzParts(c, { kind, juz }));
        close();
      },
    },
  };
}
