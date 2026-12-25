import { pickRuleAnswer, ruleAnswerKey, ruleOptions } from '@ab/client-core';
import { FormAlert, SegmentedControl, t } from '@ab/web-kit';
import { RuleLines } from '@/features/platform/settings/values/gender-rule/RuleLines';
import type { RuleAnswersProps } from './RuleAnswers.types';

/** The two answers, what the picked one changes, and why a save was refused. */
export function RuleAnswers({ editor, lines, refused }: RuleAnswersProps) {
  return (
    <div className="grid gap-4">
      <SegmentedControl
        className="justify-self-start"
        label={t.genderRule.name}
        options={ruleOptions(t.genderRule)}
        value={ruleAnswerKey(editor.chosen)}
        onChange={(answer) => pickRuleAnswer(editor, answer)}
      />
      <div aria-live="polite">
        <RuleLines lines={lines} />
      </div>
      {refused !== null && <FormAlert>{refused}</FormAlert>}
    </div>
  );
}
