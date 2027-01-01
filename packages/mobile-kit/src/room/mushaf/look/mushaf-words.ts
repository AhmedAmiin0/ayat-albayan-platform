import { mushafWordLabel, type MushafWordView, type WordLabelWords } from '@ab/client-core/mushaf';
import { indicDigits } from '@ab/core';
import { MARK_KINDS, type MarkKind, type WordKey } from '@ab/shared';
import { t } from '../../../lib/i18n/i18n';
import { locale } from '../../../lib/i18n/locale';

/** Page, juz and verse numbers as the printed mushaf writes them in the Arabic UI. */
export const mushafNumber = (value: number): string =>
  locale === 'ar' ? indicDigits(value) : String(value);

/** The word and its verse, then its mark, its shading and who points at it. */
export const wordLabel = (
  view: MushafWordView,
  at: { word: WordKey; text: string },
  pointer: WordLabelWords['pointer'] = t.mushaf.pointer,
): string => mushafWordLabel(view, at, { ...t.mushaf, pointer, number: mushafNumber });

/** What each tint means: the mark kinds, then a shaded verse. */
export const LEGEND: readonly { key: string; label: string; kind: MarkKind | null }[] = [
  ...MARK_KINDS.map((kind) => ({ key: kind, label: t.mushaf.kinds[kind], kind })),
  { key: 'shade', label: t.mushaf.shaded, kind: null },
];
