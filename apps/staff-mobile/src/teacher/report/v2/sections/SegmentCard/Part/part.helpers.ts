import type { Grade } from '@ab/shared';
import { rangeLabel, rangeMeta } from '@ab/client-core';
import { t, locale } from '@ab/mobile-kit';
import { gradePart } from '@/teacher/report/v2/hooks/content-edit';
import type { PartProps } from './Part.types';

const metaOf = ({ later, segment }: PartProps) =>
  later && segment ? rangeMeta(segment, t.reports.v2) : null;
const labelOf = ({ segment }: PartProps) =>
  segment ? rangeLabel(segment, { words: t.reports.v2, lang: locale }) : t.reports.v2.pickRange;

export function partView(props: PartProps) {
  const { s, kind, onOpen, segment, index } = props;
  const v2 = t.reports.v2;
  const title = v2.segment[kind];
  return {
    meta: metaOf(props),
    label: labelOf(props),
    open: () => onOpen(index),
    title,
    grade: segment?.grade ?? null,
    onGrade: (grade: Grade) => s.edit((c) => gradePart(c, { index, grade })),
    gradeLocked: s.locked || !segment,
    canRemove: segment !== null && !s.locked,
    removeLabel: `${v2.removeSegment} — ${title}`,
    remove: () => s.edit((c) => ({ ...c, segments: c.segments.filter((_, i) => i !== index) })),
  };
}
