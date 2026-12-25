import { t } from '@ab/web-kit';
import { stackedClass } from '@/components/data-table/stacked-class';
import { TableBox } from '@/components/data-table/TableBox';
import { ZoneLine } from '@/features/teaching/schedule/stand-in/ZoneLine';
import { LeaveRow } from './LeaveRow';
import type { LeaveTableProps } from './LeaveTable.types';
import { useLeaveTable } from './use-leave-table';

/** One line a lesson, by time; under 640px each lesson is a block of its own. */
export function LeaveTable({ states, outcomes, clock, actions, round }: LeaveTableProps) {
  const { table } = useLeaveTable({ round });
  const { title, columns: C } = t.hr.standIn.web;
  return (
    <>
      <ZoneLine tz={clock.tz} />
      <TableBox className={stackedClass}>
        <table ref={table} aria-label={title} className="w-full border-collapse text-sm">
          <thead className="bg-sunk">
            <tr>
              {[C.time, C.student, C.proposed, C.decision].map((head) => (
                <th
                  key={head}
                  scope="col"
                  className="px-3 py-2.5 text-start text-xs font-semibold text-ink-2"
                >
                  {head}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {states.map((state) => (
              <LeaveRow
                key={state.row.lesson.id}
                state={state}
                outcome={outcomes[state.row.lesson.id]}
                clock={clock}
                actions={actions}
              />
            ))}
          </tbody>
        </table>
      </TableBox>
    </>
  );
}
