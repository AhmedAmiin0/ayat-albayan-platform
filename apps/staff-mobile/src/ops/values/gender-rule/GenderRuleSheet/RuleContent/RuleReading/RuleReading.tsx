import { ruleAnswer } from '@ab/client-core';
import { AppText, Note, t, type, useTheme } from '@ab/mobile-kit';
import { RuleChange } from '@/ops/values/gender-rule/GenderRuleSheet/RuleContent/RuleChange';
import type { RuleReadingProps } from './RuleReading.types';

/** The rule for somebody who may not change it: the answer, who may, and the last change. */
export function RuleReading({ view }: RuleReadingProps) {
  const { color } = useTheme();
  return (
    <>
      <AppText
        style={{
          fontFamily: type.ui[600],
          fontSize: type.size.base,
          lineHeight: type.lineHeight(type.size.base),
          color: color.ink,
        }}
      >
        {ruleAnswer(view.on, t.genderRule)}
      </AppText>
      <Note>{t.genderRule.holder}</Note>
      <RuleChange changed={view.changed} />
    </>
  );
}
