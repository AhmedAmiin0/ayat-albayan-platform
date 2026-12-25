import { Card, EmptyState, QueryState } from '@ab/web-kit';
import { STAFF_TABLE_BOX, StaffTable } from '@/features/people/staff/StaffTable';
import type { TabPageProps } from '@/features/people/staff/settings/tab-page.types';
import { DepartmentDialog } from './DepartmentDialog';
import { DepartmentRow } from './DepartmentRow';
import { DEPARTMENT_HEADS, hasNobody } from './departments-tab.helpers';
import { useDepartmentsTab } from './use-departments-tab';
import { WithoutLine } from './WithoutLine';

/** Board SetDepartments: who leads each department and who is in it. */
export function DepartmentsTab(props: TabPageProps) {
  const { words, groups, dialog, onEdit } = useDepartmentsTab(props);
  return (
    <div className="grid gap-4">
      <QueryState
        query={groups}
        rows={4}
        errorText={words.loadError}
        isEmpty={hasNobody}
        empty={<EmptyState title={words.empty}>{words.emptyHint}</EmptyState>}
      >
        {({ items, without }) => (
          <>
            <WithoutLine count={without} />
            <Card className={STAFF_TABLE_BOX}>
              <StaffTable caption={words.caption} heads={DEPARTMENT_HEADS}>
                {items.map((department) => (
                  <DepartmentRow key={department.id} department={department} onEdit={onEdit} />
                ))}
              </StaffTable>
            </Card>
          </>
        )}
      </QueryState>
      {dialog && <DepartmentDialog {...dialog} />}
    </div>
  );
}
