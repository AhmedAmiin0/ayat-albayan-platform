import { DefaultCell } from '@/features/platform/settings/values/cells/InfoCells';
import { cellClass, sideCellClass } from '@/features/platform/settings/values/rows/row-classes';
import type { CustomSideCellsProps } from './CustomSideCells.types';

/** A custom value's wide-screen cells: no default, its last change, and its menu. */
export function CustomSideCells({ updated, menu }: CustomSideCellsProps) {
  return (
    <>
      <td className={sideCellClass}>
        <DefaultCell text="—" />
      </td>
      <td className={sideCellClass}>
        <small className="text-xs text-ink-2">{updated}</small>
      </td>
      <td className={cellClass}>{menu}</td>
    </>
  );
}
