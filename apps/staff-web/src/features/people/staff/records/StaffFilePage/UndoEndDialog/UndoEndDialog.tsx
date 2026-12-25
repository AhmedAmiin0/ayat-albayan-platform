import { t } from '@ab/web-kit';
import { ConfirmDialog } from '@/features/people/staff/records/ConfirmDialog';
import type { UndoEndDialogProps } from './UndoEndDialog.types';
import { useUndoEndDialog } from './use-undo-end-dialog';

const G = t.hr.file.ending;

/** Takes the end of somebody's work back, with the contract it closed. */
export function UndoEndDialog(props: UndoEndDialogProps) {
  const { undo, onYes } = useUndoEndDialog(props);
  return (
    <ConfirmDialog
      title={G.undoTitle}
      text={G.undoText}
      yes={G.undo}
      onYes={onYes}
      onClose={props.onClose}
      write={undo}
    />
  );
}
