import { useBookStatus, useWordMarks } from '@ab/client-core/books';
import { useTheme } from '../../../../../../theme';
import { kindStyle, letterStyle, markSign, signStyle } from '../../../../../mushaf/look';
import { kindsOn, markedRuns, typedWordLabel, wordKey } from './typed-word.helpers';
import type { TypedWordProps } from './TypedWord.types';

/** One word: subscribed to its own marks only (docs/73 render budget). */
export function useTypedWord({ room, pen, at, text }: TypedWordProps) {
  const { color } = useTheme();
  const marks = useWordMarks(room.store, at);
  const { canMark } = useBookStatus(room.store);
  const whole = marks.kinds.at(-1);
  const key = wordKey(at);
  return {
    key,
    label: typedWordLabel(at, text, kindsOn(marks)),
    canMark,
    tap: canMark ? () => pen.tapWord(at) : undefined,
    style: whole === undefined ? undefined : kindStyle(whole, color),
    runs:
      marks.letters.length === 0
        ? null
        : markedRuns(text, marks.letters).map((run, i) => ({
            id: run.l === null ? `${i}` : `typed-letter-${key}-${run.l}`,
            text: run.text,
            style: run.k === null ? undefined : letterStyle(run.k, color),
          })),
    signs: kindsOn(marks).map((k) => ({ k, text: markSign(k), style: signStyle(k, color) })),
  };
}
