import { byAyah, fillSlots, withoutMark, type MarkRef } from '@ab/client-core';
import { surahName } from '@ab/shared';
import { t } from '@ab/web-kit';
import type { WordMarksCardProps, WordMarksCardView } from './WordMarksCard.types';

/** The kept marks by ayah; removing one changes only what this report sends (docs/73). */
export function wordMarksCardView({ s }: WordMarksCardProps): WordMarksCardView {
  const r = t.mushaf.report;
  const groups = byAyah(s.values.content.wordMarks ?? []).map((g) => ({
    ...g,
    key: `${g.surah}:${g.ayah}`,
    title: fillSlots(r.ayah, { surah: surahName(g.surah), ayah: g.ayah }),
  }));
  const remove = (ref: MarkRef) =>
    s.setContent((c) => ({ ...c, wordMarks: withoutMark(c.wordMarks ?? [], ref) }));
  return {
    groups,
    kindOf: (kind) => r.kinds[kind],
    removeLabel: (text) => fillSlots(r.remove, { text }),
    remove,
  };
}
