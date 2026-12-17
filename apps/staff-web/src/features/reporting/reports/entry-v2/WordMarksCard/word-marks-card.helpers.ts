import { fillSlots } from '@ab/client-core';
import { byAyah, withoutMark, type MarkRef } from '@ab/client-core/mushaf';
import { surahName, type ReportWordMark } from '@ab/shared';
import { wordParts } from '@ab/shared/mushaf';
import { t } from '@ab/web-kit';
import type { WordMarksCardProps, WordMarksCardView } from './WordMarksCard.types';

/** A mark whose page was not read is named by its place in the ayah, never by its key. */
const textOf = (m: ReportWordMark): string =>
  m.text ?? fillSlots(t.mushaf.report.wordN, { n: wordParts(m.word)[2] });

/** A Uthmani word is drawn in the mushaf face, as the page showed it; a placeholder is not. */
const wordClass = (m: ReportWordMark): string =>
  m.text === undefined ? 'text-body font-semibold' : 'font-mushaf text-lg leading-normal';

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
    textOf,
    wordClass,
    removeLabel: (m) => fillSlots(r.remove, { text: textOf(m) }),
    remove,
  };
}
