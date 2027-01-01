import type { WordMarks } from '@ab/client-core/books';
import type { MarkKind, WordLocator } from '@ab/shared';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { cn } from '@ab/web-kit/lib/utils';
import { MARK_LOOK } from '@ab/web-kit/classroom/room/mushaf/stage/mushaf-look';
import { mushafNumber } from '@ab/web-kit/classroom/room/mushaf/stage/mushaf-numbers';
import { wordKeyOf } from '@ab/web-kit/classroom/room/books/typed/word-key';
import { LETTER_LOOK } from '@ab/web-kit/classroom/room/books/typed/typed-look';

const BASE =
  'inline-block min-h-11 min-w-11 text-center cursor-pointer rounded-sm border-b-2 border-transparent px-0.5 ' +
  'transition-colors motion-reduce:transition-none disabled:cursor-default';

const HALF = ['sadr', 'ajuz'] as const;

const fill = (template: string, values: Readonly<Record<string, string>>): string =>
  template.replace(/\{(\w+)\}/gu, (all, key: string) => values[key] ?? all);

const kindNames = (marks: WordMarks): string[] => [
  ...marks.kinds.map((k) => t.mushaf.kinds[k]),
  ...marks.letters.map((m) => `${t.mushaf.kinds[m.k]} (${mushafNumber(m.l + 1)})`),
];

const markedLabel = (label: string, names: string[]): string =>
  fill(t.bookRoom.typed.marked, { label, kinds: names.join(t.bookReport.separator) });

interface WordInput {
  at: WordLocator;
  text: string;
  marks: WordMarks;
}

/** The word's label, look and probe attributes from its marks. */
export function verseWordView({ at, text, marks }: WordInput) {
  const half = t.bookReport.halves[HALF[at.h]];
  const label = fill(t.bookRoom.typed.word, { word: text, n: mushafNumber(at.n), half });
  const names = kindNames(marks);
  const kind = marks.kinds.at(-1);
  return {
    key: wordKeyOf(at),
    kind,
    letters: marks.letters.map((m) => `${m.l}:${m.k}`).join(',') || undefined,
    label: names.length === 0 ? label : markedLabel(label, names),
    className: cn(BASE, kind && MARK_LOOK[kind]),
    runClass: (k: MarkKind | null): string | undefined => (k === null ? undefined : LETTER_LOOK[k]),
  };
}
