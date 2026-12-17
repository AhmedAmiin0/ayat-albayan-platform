import { useMushafCanPoint, useMushafWord } from '@ab/client-core/mushaf';
import { useTheme } from '../../../../theme';
import { wordLabel, wordStyle } from '../../look';
import type { PageWordProps } from './PageWord.types';

/** One word: subscribed to its own mark, shading and pointer only (docs/73 render budget). */
export function usePageWord({ room, pen, word, text }: PageWordProps) {
  const { color } = useTheme();
  const view = useMushafWord(room.mushaf, word);
  const canTap = useMushafCanPoint(room.mushaf);
  return {
    label: wordLabel(view, { word, text }),
    style: wordStyle(view, color),
    canTap,
    tap: canTap ? () => pen.tapWord(word) : undefined,
  };
}
