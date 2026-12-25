import { ruleAnswer } from '@ab/client-core';
import { t } from '@ab/web-kit';
import type { RuleValueProps } from './RuleValue.types';

/** The saved answer; both look the same, and who may not change it reads who may. */
export function RuleValue({ view }: RuleValueProps) {
  return (
    <span className="grid gap-0.5">
      <span className="text-sm text-ink">{ruleAnswer(view.on, t.genderRule)}</span>
      {!view.may_change && <small className="text-xs text-ink-2">{t.genderRule.holder}</small>}
    </span>
  );
}
