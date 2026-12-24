import { Dialog, FormAlert, InlineConfirm, t } from '@ab/web-kit';
import type { MoveDialogProps } from './MoveDialog.types';
import { StageRow } from './StageRow';

/**
 * move to…: every stage; an open one is a button, a closed one and the current one a plain row
 * with its reason. A confirm replaces the list inside the same dialog, never a dialog over a
 * dialog. Leads and deals share it.
 */
export function MoveDialog(props: MoveDialogProps) {
  const { locked, confirm } = props;
  return (
    <Dialog layout="sheet" title={props.title} onClose={props.onClose}>
      {locked !== null && <p className="text-sm text-ink-2">{locked}</p>}
      {locked === null && confirm !== null && (
        <div data-move-confirm>
          <InlineConfirm
            message={confirm.message}
            confirmLabel={t.crm.pipeline.move.confirm}
            cancelLabel={t.crm.pipeline.move.back}
            busy={props.pending}
            onConfirm={confirm.onConfirm}
            onCancel={confirm.onCancel}
          />
        </div>
      )}
      {locked === null && confirm === null && (
        <ul className="grid gap-2">
          {props.rows.map((row) => (
            <StageRow key={row.key} row={row} disabled={props.pending} onPick={props.onPick} />
          ))}
        </ul>
      )}
      {props.error !== null && <FormAlert className="mt-3">{props.error}</FormAlert>}
    </Dialog>
  );
}
