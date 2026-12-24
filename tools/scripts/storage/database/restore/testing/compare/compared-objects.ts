import type { Allowed, Comparison } from '../../compare/compare.types.ts';
import { compareEntries } from '../../compare/entries.ts';
import { type DumpEntry, readEntries } from '../../dump-text/index.ts';
import { type ObjectText, schemaText } from '../schema-text/index.ts';

const read = (objects: readonly ObjectText[]): DumpEntry[] => readEntries(schemaText(...objects));

/** What a schema text with the objects `copy` and one with the objects `target` have apart. */
export const compared = (
  copy: readonly ObjectText[],
  target: readonly ObjectText[],
  allowed: readonly Allowed[] = [],
): Pick<Comparison, 'differences' | 'counted' | 'allowed'> =>
  compareEntries({ copy: read(copy), target: read(target) }, allowed);

/** `kind object: fault` of every difference that is red. */
export const told = (copy: readonly ObjectText[], target: readonly ObjectText[]): string[] =>
  compared(copy, target).differences.map(
    ({ kind, subject, fault }) => `${kind} ${subject.shown}: ${fault}`,
  );
