import type { GenderRuleSave } from '@ab/settings';
import type { SecondQuestion } from './gender-rule.second.port';
import type { RulePlan, StoredAnswer, StoredRule } from './gender-rule.types';

interface Answer {
  stored: StoredAnswer<boolean> | StoredAnswer<number>;
  seen: boolean | number;
  value: boolean | number;
  isLooser: boolean;
}

const isNew = ({ stored, value }: Answer): boolean => stored.value !== value;

/** An answer that stays is written once too: from then on the row says that a person chose it. */
const isWritten = (answer: Answer): boolean => isNew(answer) || answer.stored.changed === null;

const answersOf = (
  { rule, second }: StoredRule,
  save: GenderRuleSave,
  question?: SecondQuestion,
): Answer[] => {
  const first = { stored: rule, seen: save.seen, value: save.on, isLooser: rule.value && !save.on };
  if (!second || !save.second || !question) return [first];
  const { value, seen } = save.second;
  return [first, { stored: second, seen, value, isLooser: question.isLooser(second.value, value) }];
};

export function planRule(
  stored: StoredRule,
  save: GenderRuleSave,
  question?: SecondQuestion,
): RulePlan {
  const answers = answersOf(stored, save, question);
  const news = answers.filter(isNew);
  return {
    isStale: answers.some((a) => a.stored.value !== a.seen),
    needsSecondYes: answers.some((a) => a.isLooser),
    writes: answers
      .filter(isWritten)
      .map(({ stored: { key, version }, value }) => ({ key, value, expectedVersion: version })),
    before: Object.fromEntries(news.map((a) => [a.stored.key, a.stored.value])),
    after: Object.fromEntries(news.map((a) => [a.stored.key, a.value])),
  };
}
