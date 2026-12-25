import { clockOf, weekdayDayMonth } from '@ab/time';
import { Avatar, t } from '@ab/web-kit';
import { rowNames } from '@/features/teaching/schedule/stand-in/decisions';
import { DecisionCell } from './DecisionCell';
import { TD } from './leave-row.helpers';
import type { LeaveRowProps } from './LeaveRow.types';
import { ProposedCell } from './ProposedCell';
import { StudentLinks } from './StudentLinks';

/** A phone has no head row to say that the second person is only proposed, so the cell says it. */
export function LeaveRow(props: LeaveRowProps) {
  const { row } = props.state;
  const names = rowNames(row, props.clock);
  const at = new Date(row.lesson.starts_at);
  return (
    <tr>
      <td className={TD}>
        <span className="block font-semibold whitespace-nowrap">
          {weekdayDayMonth(at, props.clock)}
        </span>{' '}
        <span className="text-xs text-ink-2 tabular-nums">{clockOf(at, props.clock)}</span>{' '}
        {row.started && (
          <span className="block text-xs font-semibold text-act">
            {t.hr.standIn.web.started.mark}
          </span>
        )}
      </td>
      <td className={TD}>
        <span className="flex items-center gap-2.5">
          <Avatar name={names.student} id={row.students[0]?.id ?? null} decorative />
          <StudentLinks students={row.students} />
        </span>
      </td>
      <td className={TD}>
        <span className="block pt-2 pb-1 text-xs text-ink-2 sm:hidden">
          {t.hr.standIn.web.columns.proposed}
        </span>
        <ProposedCell {...props} names={names} />
      </td>
      <td className={TD}>
        <div className="max-sm:pt-2">
          <DecisionCell {...props} names={names} />
        </div>
      </td>
    </tr>
  );
}
