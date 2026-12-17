import { ayahWords, pageSections, type AyahBlock } from '@ab/client-core/mushaf';
import { type, useTheme } from '../../../../theme';
import type { PageRunItem, PageTextProps } from './PageText.types';

/** A verse as the paragraph draws it: each word, then its end mark. */
const verseItems = (ayah: AyahBlock): PageRunItem[] => [
  ...ayahWords(ayah).map((w): PageRunItem => ({ type: 'word', ...w })),
  { type: 'end', key: `${ayah.s}:${ayah.a}`, surah: ayah.s, ayah: ayah.a },
];

/** The page grouped into its runs, and the mushaf text style (large, airy, right to left). */
export function usePageText({ page, face }: PageTextProps) {
  const { color } = useTheme();
  return {
    sections: pageSections(page).map((s) => ({ ...s, items: s.ayat.flatMap(verseItems) })),
    text: {
      fontFamily: face,
      fontSize: type.size.h3,
      lineHeight: type.lineHeight(type.size.h1),
      color: color.ink,
      writingDirection: 'rtl',
    } as const,
  };
}
