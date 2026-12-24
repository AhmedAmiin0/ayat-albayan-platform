import { useBookLetterFor } from '@ab/client-core/books';
import { baseLetterCount, letterParts, locatorWord } from '@ab/shared';
import { t } from '../../../../lib/i18n/i18n';
import { type, useTheme } from '../../../../theme';
import { mushafNumber } from '../../../mushaf/look';
import type { LetterSheetProps } from './LetterSheet.types';

const T = t.bookRoom.typed;

/** One button per base letter of the word, tashkeel kept on its letter (docs/74 Phase 2). */
const lettersOf = (word: string) =>
  Array.from({ length: baseLetterCount(word) }, (_, l) => {
    const letter = letterParts(word, l)?.letter ?? '';
    const label = T.letter.replace('{n}', mushafNumber(l + 1)).replace('{letter}', letter);
    return { l, letter, label };
  });

/** The tapped word whose letter the teacher or student picks; open while the pen waits for one. */
export function useLetterSheet({ pen, book, face }: LetterSheetProps) {
  const { color } = useTheme();
  const at = useBookLetterFor(pen);
  const word = book !== null && at !== null ? locatorWord(book, at) : null;
  return {
    open: word !== null,
    word: word ?? '',
    title: T.letterTitle.replace('{word}', word ?? ''),
    letters: lettersOf(word ?? ''),
    large: {
      fontFamily: face,
      fontSize: type.size.h1,
      lineHeight: type.lineHeight(type.size.h1),
      color: color.ink,
      textAlign: 'center' as const,
      writingDirection: 'rtl' as const,
    },
    pick: (l: number) => pen.pickLetter(l),
    close: () => pen.closeLetter(),
  };
}
