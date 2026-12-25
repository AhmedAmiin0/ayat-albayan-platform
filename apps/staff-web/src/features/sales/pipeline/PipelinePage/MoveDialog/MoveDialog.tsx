import { Dialog, FormAlert, InlineConfirm, t } from '@ab/web-kit';
import type { MoveDialogProps } from './MoveDialog.types';
import { StageRow } from './StageRow';
import { useMoveDialog } from './use-move-dialog';

/**
 * move to…: all 8 stages; an open one is a button, a closed one a plain row with its reason. A
 * confirm replaces the list inside the same dialog, never a dialog over a dialog.
 */
export function MoveDialog(props: MoveDialogProps) {
  const v = useMoveDialog(props);
  return (
    <Dialog layout="sheet" title={v.title} onClose={props.onClose}>
      {v.locked !== null && <p className="text-sm text-ink-2">{v.locked}</p>}
      {v.locked === null && v.confirming !== null && (
        <div data-move-confirm>
          <InlineConfirm
            message={v.confirmText ?? ''}
            confirmLabel={t.crm.pipeline.move.confirm}
            cancelLabel={t.crm.pipeline.move.back}
            busy={props.pending}
            onConfirm={v.confirm}
            onCancel={v.back}
          />
        </div>
      )}
      {v.locked === null && v.confirming === null && (
        <ul className="grid gap-2">
          {v.rows.map((row) => (
            <StageRow key={row.move.stage} row={row} disabled={props.pending} onPick={v.pick} />
          ))}
        </ul>
      )}
      {props.error !== null && <FormAlert className="mt-3">{props.error}</FormAlert>}
    </Dialog>
  );
}
