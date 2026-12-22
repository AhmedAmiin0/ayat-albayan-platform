import { FormDialog } from '@/features/messaging/contacts/FormDialog';
import type { FieldDialogProps } from './FieldDialog.types';
import { KindSelect } from './KindSelect';
import { TEXT_FIELDS } from './field-dialog.helpers';
import { useFieldDialog } from './use-field-dialog';

/** The kind is chosen once: an existing field keeps it; the choices show for a choice field. */
export function FieldDialog(props: FieldDialogProps) {
  const { form, ...v } = useFieldDialog(props);
  return (
    <form.AppForm>
      <FormDialog {...v.dialog}>
        <form.AppField name="kind">
          {(f) => (
            <KindSelect
              value={f.state.value}
              onChange={f.handleChange}
              disabled={v.fixedKind}
              kinds={v.kinds}
            />
          )}
        </form.AppField>
        <form.AppField name="name">{(f) => <f.TextField {...TEXT_FIELDS.name} />}</form.AppField>
        <form.Subscribe selector={v.isChoiceKind}>
          {(choice) =>
            choice && (
              <>
                {v.saved.length > 0 && (
                  <div className="grid gap-1 text-sm">
                    <span className="font-medium">{v.savedLabel}</span>
                    <ul aria-label={v.savedLabel} className="flex flex-wrap gap-1">
                      {v.saved.map((c) => (
                        <li key={c} className="rounded-full bg-sunk px-3 py-1 text-ink-2">
                          {c}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <form.AppField name="choices">
                  {(f) => <f.TextField {...v.choicesField} />}
                </form.AppField>
              </>
            )
          }
        </form.Subscribe>
      </FormDialog>
    </form.AppForm>
  );
}
