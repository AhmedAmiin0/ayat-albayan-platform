import { Field, formErrorText, t } from '@ab/web-kit';
import { FormDialog, OptionSelect } from '@/features/messaging/contacts';
import { ContactChoice } from './ContactChoice';
import type { DealDialogProps } from './DealDialog.types';
import { DEAL_MESSAGES } from './deal-dialog.helpers';
import { useDealDialog } from './use-deal-dialog';

/** "new deal" and "add": creates no lead and sends nothing. */
export function DealDialog(props: DealDialogProps) {
  const { form, dialog, stages } = useDealDialog(props);
  return (
    <form.AppForm>
      <FormDialog {...dialog}>
        <form.Field name="contact_id">
          {(f) => (
            <ContactChoice
              value={f.state.value}
              onChange={f.handleChange}
              error={formErrorText(f.state.meta.errors, DEAL_MESSAGES)}
            />
          )}
        </form.Field>
        <form.AppField name="title">
          {(f) => (
            <f.TextField
              label={t.crm.pipeline.deals.title}
              required
              maxLength={60}
              messages={DEAL_MESSAGES}
            />
          )}
        </form.AppField>
        <form.Field name="stage_id">
          {(f) => (
            <Field label={t.crm.pipeline.deals.stage} required>
              {(control) => (
                <OptionSelect
                  id={control.id}
                  label={t.crm.pipeline.deals.stage}
                  options={stages}
                  value={f.state.value}
                  onChange={f.handleChange}
                />
              )}
            </Field>
          )}
        </form.Field>
      </FormDialog>
    </form.AppForm>
  );
}
