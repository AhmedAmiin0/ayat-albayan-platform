import type { z } from 'zod';
import { MOST_QUARTERS, totalOf } from '../points';
import type { CheckedScheme, SchemeCheck } from './scheme-checks.types';

const repeats = (names: readonly string[]): boolean => new Set(names).size < names.length;

const keysOf = (rows: readonly { key: string }[]): string[] => rows.map(({ key }) => key);

const tapsKeys = ({ parts }: CheckedScheme): string[] =>
  parts.flatMap((part) => (part.by === 'taps' ? [part.key] : []));

const CHECKS: readonly SchemeCheck[] = [
  { path: 'parts', message: 'same_key', broken: ({ parts }) => repeats(keysOf(parts)) },
  { path: 'kinds', message: 'same_key', broken: ({ kinds }) => repeats(keysOf(kinds)) },
  {
    path: 'kinds',
    message: 'same_look',
    broken: ({ kinds }) => repeats(kinds.map(({ sign, line }) => `${line} ${sign}`)),
  },
  {
    path: 'parts',
    message: 'too_many_points',
    broken: ({ parts }) => totalOf(parts.map((part) => part.out_of)) > MOST_QUARTERS,
  },
  {
    path: 'kinds',
    message: 'kind_part',
    broken: (scheme) => scheme.kinds.some((kind) => !tapsKeys(scheme).includes(kind.part)),
  },
  {
    path: 'parts',
    message: 'part_without_kind',
    broken: (scheme) =>
      tapsKeys(scheme).some((key) => scheme.kinds.every((kind) => kind.part !== key)),
  },
  {
    path: 'lose_after',
    message: 'lose_after_kind',
    broken: ({ kinds, lose_after: lose }) =>
      lose !== null && kinds.every((kind) => kind.key !== lose.kind),
  },
];

/** The keys of a scheme point at each other; a broken one would mark an exam wrongly. */
export function checkScheme(scheme: CheckedScheme, ctx: z.RefinementCtx): void {
  for (const { path, message, broken } of CHECKS) {
    if (broken(scheme)) ctx.addIssue({ code: 'custom', path: [path], message });
  }
}
