import { useMushafCanPoint, useMushafWord } from '@ab/client-core/mushaf';
import { t } from '../../../../lib/i18n/i18n';
import { useTheme } from '../../../../theme';
import { markSign, signStyle, tagStyle, wordLabel, wordStyle } from '../../look';
import type { PageWordProps } from './PageWord.types';

/** One word: subscribed to its own mark, shading and pointer only (docs/73 render budget). */
export function usePageWord({ room, pen, word, text }: PageWordProps) {
  const { color } = useTheme();
  const view = useMushafWord(room.mushaf, word);
  const canTap = useMushafCanPoint(room.mushaf);
  return {
    label: wordLabel(view, { word, text }),
    style: wordStyle(view, color),
    sign: view.mark ? { text: markSign(view.mark), style: signStyle(view.mark, color) } : null,
    tag: view.pointer
      ? { text: ` ${t.mushaf.pointer[view.pointer]} `, style: tagStyle(color) }
      : null,
    canTap,
    tap: canTap ? () => pen.tapWord(word) : undefined,
  };
}
