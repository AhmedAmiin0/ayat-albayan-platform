import { t } from '@ab/mobile-kit';
import { ValueRow } from '@/ops/values/table/ValueRow';
import type { GenderRuleRowProps } from './GenderRuleRow.types';
import { useGenderRuleRow } from './use-gender-rule-row';

/** Who teaches the girls, as a row of the table; its right is its own, not `settings.write`. */
export function GenderRuleRow(props: GenderRuleRowProps) {
  const { answer, mayChange } = useGenderRuleRow(props);
  return (
    <ValueRow
      label={t.genderRule.name}
      value={answer}
      editable={mayChange}
      onPress={props.onOpen}
    />
  );
}
