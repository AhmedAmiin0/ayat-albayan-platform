import { QueryState, t } from '@ab/web-kit';
import { SelectFilterField as SelectField } from '@/components/table-toolbar/fields';
import type { DepartmentFieldProps } from './DepartmentField.types';
import { useDepartmentField } from './use-department-field';

const waiting = (
  <p role="status" className="text-xs text-ink-2">
    {t.common.loading}
  </p>
);

/** The department of one person; a list that is not there yet is said under the select. */
export function DepartmentField(props: DepartmentFieldProps) {
  const { groups, select } = useDepartmentField(props);
  return (
    <div className="grid gap-1.5">
      <SelectField {...select} />
      <QueryState query={groups} errorText={t.hr.departments.loadError} loading={waiting}>
        {() => null}
      </QueryState>
    </div>
  );
}
