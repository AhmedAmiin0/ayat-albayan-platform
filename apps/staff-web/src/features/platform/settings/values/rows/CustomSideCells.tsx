import type { ReactNode } from 'react';
import { useClock } from '@ab/web-kit';
import { formatDateTime } from '@/features/sales/leads';
import { DefaultCell } from '@/features/platform/settings/values/cells/InfoCells';
import { cellClass, sideCellClass } from './row-classes';

/** A custom value's wide-screen cells: no default, its last change, and its menu. */
export function CustomSideCells({ updatedAt, menu }: { updatedAt: string; menu: ReactNode }) {
  const clock = useClock();
  return (
    <>
      <td className={sideCellClass}>
        <DefaultCell text="—" />
      </td>
      <td className={sideCellClass}>
        <small className="text-xs text-ink-2">{formatDateTime(updatedAt, clock)}</small>
      </td>
      <td className={cellClass}>{menu}</td>
    </>
  );
}
