import { Button, Dialog, FormAlert } from '@ab/web-kit';
import type { ActionDialogProps } from './ActionDialog.types';
import { footerOf } from './action-dialog.helpers';

/** A dialog with one confirm: a short card for a delete, else a sheet with its fields. */
export function ActionDialog(props: ActionDialogProps) {
  const buttons = footerOf(props);
  return (
    <Dialog
      compact={props.danger}
      layout={props.danger === true ? undefined : 'sheet'}
      title={props.title}
      description={props.description}
      onClose={props.onClose}
      actions={buttons.map((b) => (
        <Button
          key={b.key}
          type="button"
          variant={b.variant}
          disabled={b.disabled}
          onClick={b.onClick}
        >
          {b.label}
        </Button>
      ))}
    >
      {props.children}
      {props.error && <FormAlert className="mt-3">{props.error}</FormAlert>}
    </Dialog>
  );
}
