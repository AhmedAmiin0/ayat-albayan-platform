import type { MushafTool, MushafWordView } from '@ab/client-core/mushaf';
import { MARK_KINDS } from '@ab/shared';
import { indicDigits } from '@ab/core';
import type { WordKey } from '@ab/shared';
import { wordParts } from '@ab/shared/mushaf';
import { t } from '../../../lib/i18n/i18n';
import { locale } from '../../../lib/i18n/locale';

/** Page, juz and verse numbers as the printed mushaf writes them in the Arabic UI. */
export const mushafNumber = (value: number): string =>
  locale === 'ar' ? indicDigits(value) : String(value);

const present = (part: string | null): part is string => part !== null;

/** The word and its verse, then its mark, its shading and who points at it. */
export function wordLabel(view: MushafWordView, at: { word: WordKey; text: string }): string {
  const where = t.mushaf.word
    .replace('{word}', at.text)
    .replace('{ayah}', mushafNumber(wordParts(at.word)[1]));
  const mark = view.mark === null ? null : t.mushaf.kinds[view.mark];
  const shaded = view.shaded ? t.mushaf.shaded : null;
  const pointer = view.pointer === null ? null : t.mushaf.pointer[view.pointer];
  return [where, mark, shaded, pointer].filter(present).join('، ');
}

/** What each tint means: the mark kinds, then a shaded verse. */
export const LEGEND: readonly { key: string; label: string; look: MushafTool }[] = [
  ...MARK_KINDS.map((kind) => ({ key: kind, label: t.mushaf.kinds[kind], look: kind })),
  { key: 'shade', label: t.mushaf.shaded, look: 'shade' },
];
