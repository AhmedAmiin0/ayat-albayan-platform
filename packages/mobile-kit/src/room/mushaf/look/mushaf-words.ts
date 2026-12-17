import { mushafWordLabel, type MushafTool, type MushafWordView } from '@ab/client-core/mushaf';
import { indicDigits } from '@ab/core';
import { MARK_KINDS, type WordKey } from '@ab/shared';
import { t } from '../../../lib/i18n/i18n';
import { locale } from '../../../lib/i18n/locale';

/** Page, juz and verse numbers as the printed mushaf writes them in the Arabic UI. */
export const mushafNumber = (value: number): string =>
  locale === 'ar' ? indicDigits(value) : String(value);

/** The word and its verse, then its mark, its shading and who points at it. */
export const wordLabel = (view: MushafWordView, at: { word: WordKey; text: string }): string =>
  mushafWordLabel(view, at, { ...t.mushaf, number: mushafNumber });

/** What each tint means: the mark kinds, then a shaded verse. */
export const LEGEND: readonly { key: string; label: string; look: MushafTool }[] = [
  ...MARK_KINDS.map((kind) => ({ key: kind, label: t.mushaf.kinds[kind], look: kind })),
  { key: 'shade', label: t.mushaf.shaded, look: 'shade' },
];
