import { Button, Dialog, t } from '@ab/web-kit';
import type { StaffFormDialogProps } from './StaffFormDialog.types';
import { useStaffFormDialog } from './use-staff-form-dialog';

/** Any form of the staff module: its fields in a panel that stays until the send is answered. */
export function StaffFormDialog(props: StaffFormDialogProps) {
  const { id, texts, submit, busy, leave } = useStaffFormDialog(props);
  return (
    <props.form.AppForm>
      <Dialog
        title={props.title}
        description={props.description}
        onClose={leave}
        actions={
          <>
            <Button type="button" variant="ghost" disabled={busy} onClick={leave}>
              {t.common.cancel}
            </Button>
            <props.form.FormSubmit form={id} label={submit} busyLabel={t.common.saving} />
          </>
        }
      >
        <props.form.FormFrame id={id} messages={texts}>
          {props.children}
        </props.form.FormFrame>
      </Dialog>
    </props.form.AppForm>
  );
}
