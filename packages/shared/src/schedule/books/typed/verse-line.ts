import type { ReportVerseMark } from '../../../reports';
import type { VerseLineText } from './typed.types';

const fill = (template: string, values: Readonly<Record<string, string>>): string =>
  template.replace(/\{(\w+)\}/gu, (all, key: string) => values[key] ?? all);

const HALF_KEY = ['sadr', 'ajuz'] as const;

/** A note mark with text says the text; any other kind says its name, then any note. */
function detailsOf(m: ReportVerseMark, text: VerseLineText): string {
  const note = m.note === null ? [] : [fill(text.note, { text: m.note })];
  const kind = m.kind === 'note' && note.length > 0 ? [] : [text.kinds[m.kind]];
  return [...kind, ...note].join(text.separator);
}

/**
 * One kept word of a typed book as the report prints it (docs/74 Phase 2), e.g. the book, verse
 * 12, the second half and the word, then its kind; `num` writes the verse number.
 */
export function verseMarkText(
  m: ReportVerseMark,
  text: VerseLineText,
  num: (n: number) => string,
): string {
  const word = m.letter === null ? m.word : fill(text.letter, { word: m.word, letter: m.letter });
  const half = text.halves[HALF_KEY[m.half]];
  const line = fill(text.verse, { book: m.book, verse: num(m.verse), half, word });
  return fill(text.kindLine, { line, details: detailsOf(m, text) });
}
