import { ruleAnswer } from './gender-rule-lines';
import type { AnswerKey, GenderRuleEditor, GenderRuleWords, RuleOption } from './gender-rule.types';

const isWomenOnly = (answer: AnswerKey): boolean => answer === 'women';

export const ruleAnswerKey = (on: boolean): AnswerKey => (on ? 'women' : 'both');

/** The stricter answer stands first. */
export const ruleOptions = (words: GenderRuleWords): RuleOption[] =>
  [true, false].map((on) => ({ value: ruleAnswerKey(on), label: ruleAnswer(on, words) }));

/** The answer that is on its way to the server stays the picked one. */
export function pickRuleAnswer(
  { isSaving, choose }: Pick<GenderRuleEditor, 'isSaving' | 'choose'>,
  answer: AnswerKey,
): void {
  if (!isSaving) choose(isWomenOnly(answer));
}
