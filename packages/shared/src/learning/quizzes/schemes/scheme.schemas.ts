import { z } from 'zod';
import { quarters } from '../points';
import { gradeSteps, percent } from './grade-steps.schemas';
import { checkScheme } from './scheme-checks';

/** The name of a part or a kind inside one scheme; taps and results keep it. */
export const schemeKey = z.string().regex(/^[a-z][a-z0-9_]{0,23}$/);

const label = z.string().trim().min(1).max(40);
const names = z.strictObject({ ar: label, en: label });
const count = z.int().min(0).max(20);

/** `taps`: the kinds take from it. `teacher`: the examiner gives it by buttons at the end. */
export const schemePart = z.strictObject({
  key: schemeKey,
  names,
  out_of: quarters.min(4),
  by: z.enum(['taps', 'teacher']),
});
export type SchemePart = z.infer<typeof schemePart>;

/** One kind of mistake. Its line and sign tell it apart, never its tone alone. */
export const schemeKind = z.strictObject({
  key: schemeKey,
  names,
  sign: z.string().trim().min(1).max(3),
  part: schemeKey,
  cost: quarters,
  free: count,
  free_per: z.enum(['exam', 'place']),
  tone: z.enum(['bad', 'act', 'neutral']),
  line: z.enum(['solid', 'dashed', 'dotted']),
});
export type SchemeKind = z.infer<typeof schemeKind>;

/** A place with more than `count` marks of `kind` is lost with its whole share. */
export const loseAfter = z.strictObject({ kind: schemeKey, count });

export const schemeBody = z
  .strictObject({
    parts: z.array(schemePart).min(1).max(4),
    kinds: z.array(schemeKind).min(1).max(6),
    lose_after: loseAfter.nullable(),
    pass_pct: percent.nullable(),
    steps: gradeSteps,
    fail_word_shown: z.boolean(),
  })
  .superRefine(checkScheme);
export type SchemeBody = z.infer<typeof schemeBody>;
