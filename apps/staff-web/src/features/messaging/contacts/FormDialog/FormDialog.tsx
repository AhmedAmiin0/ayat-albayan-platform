import { Button, Dialog, t } from '@ab/web-kit';
import type { FormDialogProps } from './FormDialog.types';

/** A route form in a dialog: the frame in the body, «cancel» and the submit in the footer. */
export function FormDialog(props: FormDialogProps) {
  const { Submit, Frame } = props;
  return (
    <Dialog
      layout={props.layout}
      title={props.title}
      description={props.description}
      onClose={props.onClose}
      actions={
        <>
          <Button type="button" variant="ghost" onClick={props.onClose}>
            {t.common.cancel}
          </Button>
          <Submit form={props.formId} label={props.submitLabel} busyLabel={t.common.saving} />
        </>
      }
    >
      <Frame id={props.formId} messages={props.messages}>
        {props.children}
      </Frame>
    </Dialog>
  );
}
