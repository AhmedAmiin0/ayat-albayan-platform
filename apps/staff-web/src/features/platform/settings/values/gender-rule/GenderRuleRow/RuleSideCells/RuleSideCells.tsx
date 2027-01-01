import { ruleAnswer } from '@ab/client-core';
import { t } from '@ab/web-kit';
import { DefaultCell, LastCell } from '@/features/platform/settings/values/cells/InfoCells';
import { changeMeta } from '@/features/platform/settings/values/gender-rule/change-meta';
import { ChangeRuleButton } from '@/features/platform/settings/values/gender-rule/GenderRuleRow/ChangeRuleButton';
import { cellClass, sideCellClass } from '@/features/platform/settings/values/rows/row-classes';
import type { RuleSideCellsProps } from './RuleSideCells.types';

/** The wide table's last three columns. Men and women is how an academy starts (R-OPEN-01). */
export function RuleSideCells({ view, onOpen }: RuleSideCellsProps) {
  return (
    <>
      <td className={sideCellClass}>
        <DefaultCell text={view ? ruleAnswer(false, t.genderRule) : '—'} />
      </td>
      <td className={sideCellClass}>{view && <LastCell meta={changeMeta(view)} />}</td>
      <td className={cellClass}>
        <ChangeRuleButton view={view} onOpen={onOpen} />
      </td>
    </>
  );
}
