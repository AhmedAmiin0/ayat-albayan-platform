import { formErrorText, t } from '@ab/web-kit';
import { Stepper } from '@/features/finance/pricing';
import type { EditFormProps } from './EditForm.types';
import { useEditForm } from './use-edit-form';

const e = t.salesMoney.usedBeforeEdit;
const STEPS = { less: t.salesMoney.usedBeforeLess, more: t.salesMoney.usedBeforeMore };

export function EditForm(props: EditFormProps) {
  const { form, from, same, messages } = useEditForm(props);
  return (
    <form.AppForm>
      <form.FormFrame submitLabel={e.save} messages={messages} blocked={same}>
        <p className="text-sm text-ink-2">{e.current.replace('{n}', String(from))}</p>
        <form.Field name="lessonsUsedBefore">
          {(f) => (
            <Stepper
              label={t.salesMoney.usedBefore}
              hint={e.hint}
              value={f.state.value}
              min={0}
              max={props.state.max}
              onChange={f.handleChange}
              stepLabels={STEPS}
              typed={false}
              error={formErrorText(f.state.meta.errors, messages)}
            />
          )}
        </form.Field>
      </form.FormFrame>
    </form.AppForm>
  );
}
