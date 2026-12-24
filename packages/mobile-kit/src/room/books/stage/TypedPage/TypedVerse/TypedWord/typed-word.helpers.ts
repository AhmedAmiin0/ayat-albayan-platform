import { letterRuns, type WordMarks } from '@ab/client-core/books';
import type { MarkKind, WordLocator } from '@ab/shared';
import { t } from '../../../../../../lib/i18n/i18n';
import { mushafNumber } from '../../../../../mushaf/look';

const T = t.bookRoom.typed;

export const wordKey = (at: WordLocator): string => `${at.n}-${at.h}-${at.w}`;

/** Every kind on the word or one of its letters, once each, in the order they came. */
export const kindsOn = (marks: WordMarks): MarkKind[] => [
  ...new Set([...marks.kinds, ...marks.letters.map((m) => m.k)]),
];

/** The word, its verse and half, then the kinds on it. */
export function typedWordLabel(at: WordLocator, text: string, kinds: readonly MarkKind[]): string {
  const half = at.h === 0 ? t.bookReport.halves.sadr : t.bookReport.halves.ajuz;
  const label = T.word
    .replace('{word}', text)
    .replace('{n}', mushafNumber(at.n))
    .replace('{half}', half);
  const names = kinds.map((k) => t.mushaf.kinds[k]).join(T.sourceSeparator);
  return kinds.length === 0 ? label : T.marked.replace('{label}', label).replace('{kinds}', names);
}

/**
 * The word cut into runs around its marked letters, each marked run with its letter index, so
 * the letter alone takes the colour while nested text keeps the Arabic joins.
 */
export function markedRuns(text: string, letters: WordMarks['letters']) {
  const indices = [...new Set(letters.map((m) => m.l))].sort((a, b) => a - b);
  let next = 0;
  return letterRuns(text, letters).map((run) => {
    const l = run.k === null ? null : (indices[next++] ?? null);
    return { ...run, l };
  });
}
