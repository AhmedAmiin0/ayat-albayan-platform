import { useBookLetterFor } from '@ab/client-core/books';
import { baseLetterCount, letterParts, locatorWord } from '@ab/shared';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { mushafNumber } from '@ab/web-kit/classroom/room/mushaf/stage/mushaf-numbers';
import type { LetterDialogProps } from './LetterDialog.types';

const fill = (template: string, values: Readonly<Record<string, string>>): string =>
  template.replace(/\{(\w+)\}/gu, (all, key: string) => values[key] ?? all);

/** The letter choice of the word the pen opened it for (docs/74 Phase 2). */
export function useLetterDialog({ pen, book }: LetterDialogProps) {
  const at = useBookLetterFor(pen);
  const word = at && locatorWord(book, at);
  const letters = Array.from({ length: word ? baseLetterCount(word) : 0 }, (_, l) => {
    const text = (word && letterParts(word, l)?.letter) ?? '';
    return {
      l,
      text,
      label: fill(t.bookRoom.typed.letter, { n: mushafNumber(l + 1), letter: text }),
    };
  });
  return {
    word,
    title: fill(t.bookRoom.typed.letterTitle, { word: word ?? '' }),
    letters,
    pick: (l: number) => pen.pickLetter(l),
    close: () => pen.closeLetter(),
  };
}
