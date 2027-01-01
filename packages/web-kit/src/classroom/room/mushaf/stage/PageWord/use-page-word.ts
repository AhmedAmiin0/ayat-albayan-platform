import { useMushafCanPoint, useMushafWord } from '@ab/client-core/mushaf';
import { roomWords } from '@ab/web-kit/classroom/room/mushaf/room/room-words';
import type { PageWordProps } from './PageWord.types';
import { pointerTag, wordClass, wordLabel } from './page-word.helpers';

/** One word: subscribed to its own mark, shading and pointer only (docs/73 render budget). */
export function usePageWord({ room, pen, word, text }: PageWordProps) {
  const view = useMushafWord(room.mushaf, word);
  const { pointer } = roomWords(room);
  return {
    mark: view.mark ?? undefined,
    pointed: view.pointer ?? undefined,
    shaded: view.shaded || undefined,
    tag: pointerTag(view, pointer),
    canTap: useMushafCanPoint(room.mushaf),
    label: wordLabel(view, { word, text, pointer }),
    className: wordClass(view),
    tap: () => pen.tapWord(word),
  };
}
