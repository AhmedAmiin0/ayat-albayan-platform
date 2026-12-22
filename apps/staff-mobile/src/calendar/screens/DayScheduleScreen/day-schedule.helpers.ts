const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** A route's date only when it is a calendar day; else the screen starts on today. */
export const pickedDate = (initial: string | undefined): string | undefined =>
  initial !== undefined && DATE.test(initial) ? initial : undefined;

export type EmptyKind = 'loading' | 'none' | 'error';

interface Read {
  isPending: boolean;
  data: unknown;
}

const EMPTY_RULES: readonly (readonly [EmptyKind, (read: Read) => boolean])[] = [
  ['loading', (read) => read.isPending],
  ['none', (read) => read.data !== undefined],
];

/** What an empty list says: still loading, no teacher matches, or the read failed. */
export const emptyOf = (read: Read): EmptyKind =>
  EMPTY_RULES.find(([, holds]) => holds(read))?.[0] ?? 'error';
