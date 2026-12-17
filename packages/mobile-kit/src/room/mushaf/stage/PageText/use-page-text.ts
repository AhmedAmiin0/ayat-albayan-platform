import { pageSections } from '@ab/client-core/mushaf';
import { type, useTheme } from '../../../../theme';
import type { PageTextProps } from './PageText.types';

/** The page grouped into its runs, and the mushaf text style (large, airy, right to left). */
export function usePageText({ page, face }: PageTextProps) {
  const { color } = useTheme();
  return {
    sections: pageSections(page),
    text: {
      fontFamily: face,
      fontSize: type.size.h3,
      lineHeight: type.lineHeight(type.size.h1),
      color: color.ink,
      writingDirection: 'rtl',
    } as const,
  };
}
