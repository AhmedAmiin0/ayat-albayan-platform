import { Checkbox, RadioChips, t } from '@ab/web-kit';
import { StaffFormDialog } from '@/features/people/staff/StaffFormDialog';
import {
  AUDIENCES,
  checksOf,
  KIND_MESSAGES,
  NAME_FIELDS,
  NUMBER_FIELDS,
} from './kind-dialog.helpers';
import type { KindDialogProps } from './KindDialog.types';
import { useKindDialog } from './use-kind-dialog';

/** One kind of paper. In use it is switched off, never deleted (docs/81 §2). */
export function KindDialog(props: KindDialogProps) {
  const { form, title, audienceName } = useKindDialog(props);
  return (
    <StaffFormDialog form={form} title={title} messages={KIND_MESSAGES} onClose={props.onClose}>
      {NAME_FIELDS.map(({ name, ...field }) => (
        <form.AppField key={name} name={name}>
          {(f) => <f.TextField {...field} messages={KIND_MESSAGES} />}
        </form.AppField>
      ))}
      <form.AppField name="audience">
        {(f) => (
          <RadioChips
            name={audienceName}
            legend={t.hr.paperKinds.dialog.audience}
            options={AUDIENCES}
            value={f.state.value}
            onChange={f.handleChange}
          />
        )}
      </form.AppField>
      {NUMBER_FIELDS.map(({ name, ...field }) => (
        <form.AppField key={name} name={name}>
          {(f) => <f.TextField {...field} messages={KIND_MESSAGES} />}
        </form.AppField>
      ))}
      {checksOf(props.kind).map(({ name, ...check }) => (
        <form.AppField key={name} name={name}>
          {(f) => <Checkbox {...check} checked={f.state.value} onCheckedChange={f.handleChange} />}
        </form.AppField>
      ))}
    </StaffFormDialog>
  );
}
