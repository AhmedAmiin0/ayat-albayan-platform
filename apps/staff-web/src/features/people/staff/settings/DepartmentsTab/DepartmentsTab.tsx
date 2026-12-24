import { Card, EmptyState, QueryState, t } from '@ab/web-kit';
import { stackedClass } from '@/components/data-table/stacked-class';
import { StaffTable } from '@/features/people/staff/StaffTable';
import type { TabPageProps } from '@/features/people/staff/settings/tab-page.types';
import { DepartmentDialog } from './DepartmentDialog';
import { DepartmentRow } from './DepartmentRow';
import { DEPARTMENT_HEADS } from './departments-tab.helpers';
import { useDepartmentsTab } from './use-departments-tab';
import { WithoutLine } from './WithoutLine';

/** Board SetDepartments: who leads each department and who is in it. */
export function DepartmentsTab(props: TabPageProps) {
  const G = t.hr.departments;
  const { groups, dialog, onEdit } = useDepartmentsTab(props);
  return (
    <div className="grid gap-4">
      <QueryState
        query={groups}
        rows={4}
        errorText={G.loadError}
        isEmpty={({ items, without }) => items.length === 0 && without === 0}
        empty={<EmptyState title={G.empty}>{G.emptyHint}</EmptyState>}
      >
        {({ items, without }) => (
          <>
            <WithoutLine count={without} />
            <Card className={stackedClass}>
              <StaffTable caption={G.caption} heads={DEPARTMENT_HEADS}>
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
