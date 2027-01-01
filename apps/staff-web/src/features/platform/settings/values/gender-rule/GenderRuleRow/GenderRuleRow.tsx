import { t } from '@ab/web-kit';
import { NameCell } from '@/features/platform/settings/values/cells/NameCell';
import {
  cellClass,
  headClass,
  rowClass,
} from '@/features/platform/settings/values/rows/row-classes';
import { GenderRuleSheet } from '@/features/platform/settings/values/gender-rule/GenderRuleSheet';
import { ChangeRuleButton } from './ChangeRuleButton';
import type { GenderRuleRowProps } from './GenderRuleRow.types';
import { RuleSideCells } from './RuleSideCells';
import { RuleState } from './RuleState';
import { useGenderRuleRow } from './use-gender-rule-row';

/**
 * Who teaches the girls: a rule with its own route, question and holder. It takes no part in the
 * page's drafts, undo, defaults and descriptions (docs/03 R-OPEN-03).
 */
export function GenderRuleRow(props: GenderRuleRowProps) {
  const r = useGenderRuleRow(props);
  return (
    <>
      <tr aria-busy={r.isBusy || undefined} className={rowClass(false)}>
        <th scope="row" abbr={t.genderRule.name} className={headClass(false)}>
          <NameCell
            label={t.genderRule.name}
            labelId={r.labelId}
            hint={r.hint}
            groupName={props.groupName}
          />
        </th>
        <td className={cellClass}>
          <span className="flex flex-wrap items-center justify-between gap-2">
            <RuleState view={r.view} isFailed={r.isFailed} onRetry={r.retry} />
            {props.phone && <ChangeRuleButton view={r.view} onOpen={r.open} />}
          </span>
        </td>
        {!props.phone && <RuleSideCells view={r.view} onOpen={r.open} />}
      </tr>
      {r.isOpen && r.view && <GenderRuleSheet view={r.view} onClose={r.close} onSaved={r.saved} />}
    </>
  );
}
