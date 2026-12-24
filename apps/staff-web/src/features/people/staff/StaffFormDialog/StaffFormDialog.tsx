import { Button, Dialog, t } from '@ab/web-kit';
import type { StaffFormDialogProps } from './StaffFormDialog.types';
import { useStaffFormDialog } from './use-staff-form-dialog';

/** Any form of the staff module: its fields in a panel, with cancel and save under them. */
export function StaffFormDialog(props: StaffFormDialogProps) {
  const { id, texts, submit } = useStaffFormDialog(props);
  const { AppForm, FormFrame, FormSubmit } = props.form;
  const actions = (
    <>
      <Button type="button" variant="ghost" onClick={props.onClose}>
        {t.common.cancel}
      </Button>
      <FormSubmit form={id} label={submit} busyLabel={t.common.saving} />
    </>
  );
  return (
    <AppForm>
      <Dialog
        title={props.title}
        description={props.description}
        onClose={props.onClose}
        actions={actions}
      >
        <FormFrame id={id} messages={texts}>
          {props.children}
        </FormFrame>
      </Dialog>
    </AppForm>
  );
}
