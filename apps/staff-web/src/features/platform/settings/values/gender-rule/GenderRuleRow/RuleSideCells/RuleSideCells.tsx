import { DefaultCell, LastCell } from '@/features/platform/settings/values/cells/InfoCells';
import { changeMeta } from '@/features/platform/settings/values/gender-rule/change-meta';
import { ChangeRuleButton } from '@/features/platform/settings/values/gender-rule/GenderRuleRow/ChangeRuleButton';
import { cellClass, sideCellClass } from '@/features/platform/settings/values/rows/row-classes';
import type { RuleSideCellsProps } from './RuleSideCells.types';

/** The wide table's last three columns; the rule has no default to go back to. */
export function RuleSideCells({ view, onOpen }: RuleSideCellsProps) {
  return (
    <>
      <td className={sideCellClass}>
        <DefaultCell text="—" />
      </td>
      <td className={sideCellClass}>{view && <LastCell meta={changeMeta(view)} />}</td>
      <td className={cellClass}>
        <ChangeRuleButton view={view} onOpen={onOpen} />
      </td>
    </>
  );
}
