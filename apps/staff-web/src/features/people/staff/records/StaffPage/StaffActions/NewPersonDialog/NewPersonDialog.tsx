import { PhoneNumberField, t, WarnLine } from '@ab/web-kit';
import { SelectFilterField as SelectField } from '@/components/table-toolbar/fields';
import { DepartmentField } from '@/features/people/staff/records/DepartmentField';
import { SameNameFile } from '@/features/people/staff/records/SameNameFile';
import { WHO_ASKED, WhoField } from '@/features/people/staff/records/WhoField';
import { StaffFormDialog } from '@/features/people/staff/StaffFormDialog';
import { OWN_NAME, WORK } from './new-person-dialog.helpers';
import type { NewPersonDialogProps } from './NewPersonDialog.types';
import { useNewPersonDialog } from './use-new-person-dialog';

/** The least a file needs; the rest is written in the file itself, which opens next. */
export function NewPersonDialog(props: NewPersonDialogProps) {
  const { words, form, entry, account, isAsked, who, losesNumber } = useNewPersonDialog(props);
  return (
    <StaffFormDialog
      form={form}
      title={words.title}
      submitLabel={words.submit}
      onClose={props.onClose}
    >
      {isAsked && (
        <form.AppField name="who" validators={WHO_ASKED}>
          {({ state, handleChange }) => (
            <WhoField
              {...who}
              value={state.value}
              issues={state.meta.errors}
              onChange={handleChange}
            />
          )}
        </form.AppField>
      )}
      {account ? (
        <div role="status" className="empty:hidden">
          <SameNameFile person={account} />
        </div>
      ) : (
        <>
          <form.AppField name="own_name">{(f) => <f.TextField {...OWN_NAME} />}</form.AppField>
          <PhoneNumberField entry={entry} label={words.phone} hint={words.phoneHint} />
        </>
      )}
      {losesNumber && <WarnLine message={t.hr.file.edit.numberLost} />}
      <form.AppField name="job_title">
        {(f) => <f.TextField label={words.jobTitle} maxLength={80} />}
      </form.AppField>
      <form.AppField name="department_id">
        {(f) => <DepartmentField value={f.state.value} onChange={f.handleChange} />}
      </form.AppField>
      <form.AppField name="work_kind">
        {(f) => <SelectField {...WORK} value={f.state.value} onChange={f.handleChange} />}
      </form.AppField>
      <form.AppField name="started_on">
        {(f) => <f.TextField label={words.startedOn} type="date" dir="ltr" />}
      </form.AppField>
    </StaffFormDialog>
  );
}
