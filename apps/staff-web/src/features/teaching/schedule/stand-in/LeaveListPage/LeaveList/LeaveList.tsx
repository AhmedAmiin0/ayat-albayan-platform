import { EmptyState, QueryState, t } from '@ab/web-kit';
import { LeaveItem } from './LeaveItem';
import { useLeaveList } from './use-leave-list';

export function LeaveList() {
  const { list, clock, isEmpty } = useLeaveList();
  return (
    <QueryState
      query={list}
      rows={3}
      isEmpty={isEmpty}
      empty={
        <EmptyState title={t.hr.standIn.web.listEmpty}>{t.hr.standIn.web.listEmptyHint}</EmptyState>
      }
    >
      {({ leaves }) => (
        <ul className="grid gap-3">
          {leaves.map((leave) => (
            <li key={leave.time_off_id}>
              <LeaveItem leave={leave} clock={clock} />
            </li>
          ))}
        </ul>
      )}
    </QueryState>
  );
}
