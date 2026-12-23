import { wordsOf } from '@ab/shared';
import { mushafNumber } from '@ab/web-kit/classroom/room/mushaf/stage/mushaf-numbers';
import { HALF_TEXT } from '@ab/web-kit/classroom/room/books/typed/typed-look';
import { VerseWord } from './VerseWord';
import type { TypedVerseProps } from './TypedVerse.types';

/**
 * One verse: its number first, then the two halves, side by side from 640px with the first half
 * on the right as a bayt is read, stacked below that with the second half indented. The halves
 * are always right to left; the number and the frame follow the profile's direction.
 */
export function TypedVerse({ verse, marking }: TypedVerseProps) {
  const halves = [verse.sadr, verse.ajuz] as const;
  return (
    <div data-testid="typed-verse" data-n={verse.n} className="flex items-start gap-3">
      <span className="w-8 shrink-0 pt-3 text-center font-sans text-sm text-ink-3">
        {mushafNumber(verse.n)}
      </span>
      <div dir="rtl" className="grid min-w-0 flex-1 gap-1 sm:grid-cols-2 sm:gap-6">
        {halves.map((text, h) => (
          <p
            key={h}
            dir="rtl"
            lang="ar"
            className={h === 1 ? `${HALF_TEXT} ps-8 sm:ps-0` : HALF_TEXT}
          >
            {wordsOf(text).map((word, w) => (
              <VerseWord
                key={`${h}:${w}`}
                marking={marking}
                at={{ n: verse.n, h: h === 0 ? 0 : 1, w }}
                text={word}
              />
            ))}
          </p>
        ))}
      </div>
    </div>
  );
}
