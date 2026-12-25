import { Button, FormAlert, t } from '@ab/web-kit';
import { SelectFilterField as SelectField } from '@/components/table-toolbar/fields';
import type { DepartmentFieldProps } from './DepartmentField.types';
import { useDepartmentField } from './use-department-field';

/** The department of one person; a list that is not there yet is said under the select. */
export function DepartmentField(props: DepartmentFieldProps) {
  const { select, waiting, failed, retry } = useDepartmentField(props);
  return (
    <div className="grid gap-1.5">
      <SelectField {...select} />
      {waiting && (
        <p role="status" className="text-xs text-ink-2">
          {t.common.loading}
        </p>
      )}
      {failed && (
        <FormAlert>
          {t.hr.departments.loadError}{' '}
          <Button type="button" variant="secondary" size="sm" onClick={retry}>
            {t.common.retry}
          </Button>
        </FormAlert>
      )}
    </div>
  );
}
