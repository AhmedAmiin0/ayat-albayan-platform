import { Button, Dialog, FormAlert, t } from '@ab/web-kit';
import { hrErrorText } from '@/features/people/staff/api';
import { leaveOf } from './confirm-dialog.helpers';
import type { ConfirmDialogProps } from './ConfirmDialog.types';

/** A change that asks first: cancel has the focus, and it stays until the answer is there. */
export function ConfirmDialog(props: ConfirmDialogProps) {
  const { title, text, yes, onYes, write } = props;
  const problem = hrErrorText(write.error, props.messages);
  const leave = leaveOf(props);
  return (
    <Dialog
      title={title}
      onClose={leave}
      compact
      actions={
        <>
          <Button variant="secondary" data-autofocus disabled={write.isPending} onClick={leave}>
            {t.common.cancel}
          </Button>
          <Button
            variant={props.danger === true ? 'danger' : 'primary'}
            disabled={write.isPending}
            onClick={onYes}
          >
            {yes}
          </Button>
        </>
      }
    >
      <div className="grid gap-3">
        <p className="text-sm">{text}</p>
        {props.detail !== undefined && (
          <p role="status" className="text-sm font-semibold text-act empty:hidden">
            {props.detail}
          </p>
        )}
        {problem !== null && <FormAlert>{problem}</FormAlert>}
      </div>
    </Dialog>
  );
}
