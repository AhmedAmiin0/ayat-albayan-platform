import { ruleAnswer } from '@ab/client-core';
import type { GenderRuleView } from '@ab/settings';
import { t } from '@ab/web-kit';

const words = t.genderRule;

/** The visible word first, then the rule and its answer. */
export const changeName = ({ on }: GenderRuleView): string =>
  words.changeNamed.replace('{name}', words.name).replace('{value}', ruleAnswer(on, words));
