import { instant } from '@ab/core';
import { z } from 'zod';

/** GET /settings/gender-rule: who teaches the girls, and who may change that. */
export const genderRuleViewSchema = z.object({
  on: z.boolean(),
  /** The last change by a person; null while the rule stands as it came. */
  changed: z.object({ at: instant, by: z.string().nullable() }).nullable(),
  may_change: z.boolean(),
  /** The page's second question, in whole numbers; null while no part of the academy asks one. */
  second: z.int().min(0).nullable(),
  /**
   * Female students whose teacher in the file, in a running rule or in a lesson ahead is a man;
   * null when they could not be counted.
   */
  girls_with_man: z.int().min(0).nullable(),
});
export type GenderRuleView = z.infer<typeof genderRuleViewSchema>;

/** PUT: `seen` is the value the person looked at; `confirmed` the second yes for a looser rule. */
export const genderRuleSaveSchema = z.strictObject({
  on: z.boolean(),
  seen: z.boolean(),
  second: z.strictObject({ value: z.int().min(0), seen: z.int().min(0) }).optional(),
  confirmed: z.boolean().default(false),
});
export type GenderRuleSave = z.output<typeof genderRuleSaveSchema>;

/** 403, 409 and 428 of the save. */
export const genderRuleErrorSchema = z.enum([
  'system_admin_only',
  'gender_rule_changed',
  'confirmation_required',
]);
export type GenderRuleError = z.infer<typeof genderRuleErrorSchema>;

/** 409 of every save that would make a new pair of a male teacher and a female student. */
export const GENDER_RULE_REFUSED = 'gender_rule';

/** Where the man stands: named in the student's file, or in rules and lessons still to come. */
export const manInSchema = z.enum(['file', 'lessons']);
export type ManIn = z.infer<typeof manInSchema>;

/** The body of that 409; only a change of a student's file says where the man stands. */
export const genderRefusalSchema = z.object({
  code: z.literal(GENDER_RULE_REFUSED),
  man_in: manInSchema.optional(),
});
