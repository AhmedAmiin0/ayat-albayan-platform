import { Checkbox, t } from '@ab/web-kit';
import { HR_ERROR_TEXT } from '@/features/people/staff/api';
import { StaffFormDialog } from '@/features/people/staff/StaffFormDialog';
import { StaffPicker } from '@/features/people/staff/StaffPicker';
import type { DepartmentDialogProps } from './DepartmentDialog.types';
import { useDepartmentDialog } from './use-department-dialog';

/** A department and who leads it. In use it is switched off, never deleted. */
export function DepartmentDialog(props: DepartmentDialogProps) {
  const D = t.hr.departments.dialog;
  const { form, title } = useDepartmentDialog(props);
  return (
    <StaffFormDialog form={form} title={title} onClose={props.onClose}>
      <form.AppField name="name">
        {(f) => <f.TextField label={D.name} maxLength={60} messages={HR_ERROR_TEXT} required />}
      </form.AppField>
      <form.AppField name="leader">
        {(f) => <StaffPicker legend={D.leader} value={f.state.value} onChange={f.handleChange} />}
      </form.AppField>
      {props.department !== null && (
        <form.AppField name="active">
          {(f) => (
            <Checkbox
              label={D.active}
              hint={D.activeHint}
              checked={f.state.value}
              onCheckedChange={f.handleChange}
            />
          )}
        </form.AppField>
      )}
    </StaffFormDialog>
  );
}
