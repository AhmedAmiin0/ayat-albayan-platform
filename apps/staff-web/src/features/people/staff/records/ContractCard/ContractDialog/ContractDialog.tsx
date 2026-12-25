import { RadioChips, t, WarnLine } from '@ab/web-kit';
import { SelectFilterField as SelectField } from '@/components/table-toolbar/fields';
import { StaffFormDialog } from '@/features/people/staff/StaffFormDialog';
import {
  FIRST_DAY,
  KINDS,
  lastDayField,
  PAID_BY,
  REST_FIELDS,
  TEXTS,
  TRIAL_FIELD,
} from './contract-dialog.helpers';
import type { ContractDialogProps } from './ContractDialog.types';
import { useContractDialog } from './use-contract-dialog';

/** One contract without an amount: that is written with the pay. */
export function ContractDialog(props: ContractDialogProps) {
  const { form, kindName, title, note } = useContractDialog(props);
  return (
    <StaffFormDialog form={form} title={title} {...TEXTS} onClose={props.onClose}>
      {note !== undefined && <WarnLine message={note} />}
      <form.AppField name="kind">
        {(f) => (
          <RadioChips
            name={kindName}
            legend={t.hr.file.contract.form.kind}
            options={KINDS}
            value={f.state.value}
            onChange={f.handleChange}
          />
        )}
      </form.AppField>
      <form.AppField name="from_day">
        {(f) => <f.TextField {...FIRST_DAY} {...TEXTS} />}
      </form.AppField>
      <form.Subscribe selector={(s) => lastDayField(s.values)}>
        {(field) => (
          <form.AppField name="until_day">
            {(f) => <f.TextField {...field} {...TEXTS} />}
          </form.AppField>
        )}
      </form.Subscribe>
      <form.AppField name="trial_until">
        {(f) => <f.TextField {...TRIAL_FIELD} {...TEXTS} />}
      </form.AppField>
      <form.AppField name="paid_by">
        {(f) => <SelectField {...PAID_BY} value={f.state.value} onChange={f.handleChange} />}
      </form.AppField>
      {REST_FIELDS.map(({ name, ...field }) => (
        <form.AppField key={name} name={name}>
          {(f) => <f.TextField {...field} {...TEXTS} />}
        </form.AppField>
      ))}
    </StaffFormDialog>
  );
}
