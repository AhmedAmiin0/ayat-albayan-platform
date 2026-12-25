import { Button, Dialog, FormAlert, t } from '@ab/web-kit';
import { hrErrorText } from '@/features/people/staff/api';
import type { ConfirmDialogProps } from './ConfirmDialog.types';

/** A change that asks first: cancel has the focus, and a refusal is said in its own words. */
export function ConfirmDialog(props: ConfirmDialogProps) {
  const { title, text, yes, onYes, onClose, write } = props;
  const problem = hrErrorText(write.error);
  return (
    <Dialog
      title={title}
      onClose={onClose}
      compact
      actions={
        <>
          <Button variant="secondary" data-autofocus onClick={onClose}>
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
        {problem !== null && <FormAlert>{problem}</FormAlert>}
      </div>
    </Dialog>
  );
}
