import { shape, type, useTheme } from '../../../theme';
import type { ListRowTitleLook, ListRowTitleView } from './ListRowTitle.types';

const TITLE = {
  plain: { size: type.size.body, weight: 600 },
  linked: { size: type.size.lg, weight: 700 },
} as const;

const META = {
  strong: { size: type.size.xs, weight: 500, ink: 'ink2', opacity: 1 },
  // The quiet meta (a phone beside a name) steps back so the name leads.
  quiet: { size: type.size['2xs'], weight: 400, ink: 'ink3', opacity: 0.85 },
} as const;

const slopFor = (lineHeight: number) =>
  Math.max(0, Math.ceil((shape.control.touch - lineHeight) / 2));

export function useListRowTitle({ linked, metaStrong }: ListRowTitleLook): ListRowTitleView {
  const { color } = useTheme();
  const head = TITLE[linked ? 'linked' : 'plain'];
  const quiet = META[metaStrong ? 'strong' : 'quiet'];
  const lineHeight = type.lineHeight(head.size);
  return {
    title: {
      flexShrink: 1,
      fontFamily: type.ui[head.weight],
      fontSize: head.size,
      lineHeight,
      color: color.ink,
    },
    meta: {
      fontFamily: type.ui[quiet.weight],
      fontSize: quiet.size,
      color: color[quiet.ink],
      opacity: quiet.opacity,
    },
    slop: linked ? slopFor(lineHeight) : 0,
  };
}
