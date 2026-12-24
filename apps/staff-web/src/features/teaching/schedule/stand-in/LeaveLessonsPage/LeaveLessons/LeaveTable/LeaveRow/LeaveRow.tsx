import { clockOf, weekdayDayMonth } from '@ab/time';
import { Avatar } from '@ab/web-kit';
import { rowNames } from '@/features/teaching/schedule/stand-in/decisions';
import { DecisionCell } from './DecisionCell';
import type { LeaveRowProps } from './LeaveRow.types';
import { ProposedCell } from './ProposedCell';

const TD = 'border-b border-rule px-3 py-3.5 align-top max-sm:basis-full';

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
        <span className="text-xs text-ink-2 tabular-nums">{clockOf(at, props.clock)}</span>
      </td>
      <td className={TD}>
        <span className="flex items-center gap-2.5">
          <Avatar name={names.student} id={row.students[0]?.id ?? null} decorative />
          <span className="font-semibold">{names.student}</span>
        </span>
      </td>
      <td className={TD}>
        <ProposedCell {...props} names={names} />
      </td>
      <td className={TD}>
        <DecisionCell {...props} names={names} />
      </td>
    </tr>
  );
}
