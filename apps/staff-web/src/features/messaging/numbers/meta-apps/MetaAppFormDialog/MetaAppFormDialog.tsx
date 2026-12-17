import { Button, Dialog, t } from '@ab/web-kit';
import { MetaAppFields } from './MetaAppFields';
import type { MetaAppFormDialogProps } from './MetaAppFormDialog.types';
import { useMetaAppFormDialog } from './use-meta-app-form-dialog';

/** Add an app, or edit one (every field is sent: the API keeps the same values). */
export function MetaAppFormDialog(props: MetaAppFormDialogProps) {
  const { form, formId, messages, title } = useMetaAppFormDialog(props);
  return (
    <form.AppForm>
      <Dialog
        title={title}
        onClose={props.onClose}
        actions={
          <>
            <Button variant="ghost" onClick={props.onClose}>
              {t.metaApps.actions.cancel}
            </Button>
            <form.FormSubmit form={formId} label={t.metaApps.actions.save} />
          </>
        }
      >
        <form.FormFrame id={formId} messages={messages}>
          <MetaAppFields form={form} messages={messages} />
        </form.FormFrame>
      </Dialog>
    </form.AppForm>
  );
}
