import { PhoneNumberField } from '@ab/web-kit';
import { SelectFilterField as SelectField } from '@/components/table-toolbar/fields';
import { DepartmentField } from '@/features/people/staff/records/DepartmentField';
import { StaffFormDialog } from '@/features/people/staff/StaffFormDialog';
import { OWN_NAME, WORK } from './new-person-dialog.helpers';
import type { NewPersonDialogProps } from './NewPersonDialog.types';
import { useNewPersonDialog } from './use-new-person-dialog';

/** The least a file needs; the rest is written in the file itself, which opens next. */
export function NewPersonDialog(props: NewPersonDialogProps) {
  const { words, form, entry, who, keyOf } = useNewPersonDialog(props);
  return (
    <StaffFormDialog
      form={form}
      title={words.title}
      submitLabel={words.submit}
      onClose={props.onClose}
    >
      {props.candidates.length > 0 && (
        <form.AppField name="who">
          {(f) => <SelectField {...who} value={keyOf(f.state.value)} onChange={f.handleChange} />}
        </form.AppField>
      )}
      <form.Subscribe selector={(state) => keyOf(state.values.who)}>
        {(key) =>
          key === '' && (
            <>
              <form.AppField name="own_name">{(f) => <f.TextField {...OWN_NAME} />}</form.AppField>
              <PhoneNumberField entry={entry} label={words.phone} hint={words.phoneHint} />
            </>
          )
        }
      </form.Subscribe>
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
