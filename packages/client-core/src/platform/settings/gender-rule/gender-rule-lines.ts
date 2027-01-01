import { genderRuleErrorSchema, type GenderRuleView } from '@ab/settings';
import { z } from 'zod';
import { apiErrorCode } from '../../../core/http';
import type { GenderRuleWords, RuleChoice, SaveErrorWords } from './gender-rule.types';

/** The saved answer in words, for the row and the two answers. */
export const ruleAnswer = (on: boolean, words: GenderRuleWords): string =>
  on ? words.onlyWomen : words.menToo;

/** The filter of the students' page exists only while the rule is on. */
export const showsGirls = ({ on, girls_with_man }: GenderRuleView): boolean =>
  on && (girls_with_man ?? 0) > 0;

/** What the picked answer changes; under the saved one, only where the girls with a man stand. */
export function ruleLines({ view, chosen, words }: RuleChoice): string[] {
  const isNew = chosen !== view.on;
  if (!chosen) return isNew ? [words.looserBooking, words.looserFilter] : [];
  const hasGirls = showsGirls({ ...view, on: chosen });
  const girls = words.stricterGirls.replace('{n}', String(view.girls_with_man));
  return [...(isNew ? [words.hint] : []), ...(hasGirls ? [girls] : [])];
}

const errorWordSchema = z.enum(['holder', 'changedMeanwhile']).nullable();
const WORD_OF_ERROR = z.record(genderRuleErrorSchema, errorWordSchema).readonly().decode({
  system_admin_only: 'holder',
  gender_rule_changed: 'changedMeanwhile',
  confirmation_required: null,
});

/** A refused save in the page's words. */
export function genderRuleSaveError(error: unknown, { on, words, failed }: SaveErrorWords): string {
  const code = genderRuleErrorSchema.safeParse(apiErrorCode(error));
  const word = code.success ? WORD_OF_ERROR[code.data] : null;
  return word === null ? failed : words[word].replace('{value}', ruleAnswer(on, words));
}
