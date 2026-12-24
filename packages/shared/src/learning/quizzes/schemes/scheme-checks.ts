import type { z } from 'zod';
import type { CheckedScheme, SchemeCheck } from './scheme-checks.types';

const repeats = (rows: readonly { key: string }[]): boolean =>
  new Set(rows.map((row) => row.key)).size < rows.length;

const tapsKeys = ({ parts }: CheckedScheme): string[] =>
  parts.flatMap((part) => (part.by === 'taps' ? [part.key] : []));

const CHECKS: readonly SchemeCheck[] = [
  { path: 'parts', message: 'same_key', broken: ({ parts }) => repeats(parts) },
  { path: 'kinds', message: 'same_key', broken: ({ kinds }) => repeats(kinds) },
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
