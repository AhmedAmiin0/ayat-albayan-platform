import { PhoneNumberField, RadioChips, t } from '@ab/web-kit';
import { SelectFilterField as SelectField } from '@/components/table-toolbar/fields';
import { DepartmentField } from '@/features/people/staff/records/DepartmentField';
import { WHO_ASKED, WhoField } from '@/features/people/staff/records/WhoField';
import { StaffFormDialog } from '@/features/people/staff/StaffFormDialog';
import { StaffPicker } from '@/features/people/staff/StaffPicker';
import { AccountNote } from './AccountNote';
import type { EditStaffDialogProps } from './EditStaffDialog.types';
import { useEditStaffDialog } from './use-edit-staff-dialog';

/** Everything of a file but its contract and papers; a name or number of an account stays there. */
export function EditStaffDialog(props: EditStaffDialogProps) {
  const { form, ...v } = useEditStaffDialog(props);
  return (
    <StaffFormDialog form={form} title={v.title} messages={v.messages} onClose={props.onClose}>
      {v.canTie && (
        <form.AppField name="who" validators={WHO_ASKED}>
          {({ state, handleChange }) => (
            <WhoField
              {...v.who}
              value={state.value}
              issues={state.meta.errors}
              onChange={handleChange}
            />
          )}
        </form.AppField>
      )}
      <AccountNote {...v.note} />
      {!v.isNamed && (
        <>
          <form.AppField name="own_name">{(f) => <f.TextField {...v.name} />}</form.AppField>
          <PhoneNumberField entry={v.entry} {...v.phone} />
        </>
      )}
      <form.AppField name="job_title">
        {(f) => <f.TextField label={t.hr.newPerson.jobTitle} maxLength={80} />}
      </form.AppField>
      <form.AppField name="department_id">
        {(f) => (
          <DepartmentField
            kept={props.person.department}
            value={f.state.value}
            onChange={f.handleChange}
          />
        )}
      </form.AppField>
      <form.AppField name="manager">
        {(f) => <StaffPicker {...v.leader} value={f.state.value} onChange={f.handleChange} />}
      </form.AppField>
      <form.AppField name="work_kind">
        {(f) => <SelectField {...v.work} value={f.state.value} onChange={f.handleChange} />}
      </form.AppField>
      <form.AppField name="residence">
        {(f) => <RadioChips {...v.residence} value={f.state.value} onChange={f.handleChange} />}
      </form.AppField>
      <form.AppField name="started_on">
        {(f) => <f.TextField label={t.hr.newPerson.startedOn} type="date" dir="ltr" />}
      </form.AppField>
    </StaffFormDialog>
  );
}
