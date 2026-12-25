import { t } from '@ab/web-kit';
import { ConfirmDialog } from '@/features/people/staff/records/ConfirmDialog';
import type { UndoEndDialogProps } from './UndoEndDialog.types';
import { useUndoEndDialog } from './use-undo-end-dialog';

/** Takes the end of somebody's work back, with the contract it closed. */
export function UndoEndDialog(props: UndoEndDialogProps) {
  const { undo, end, messages, onYes } = useUndoEndDialog(props);
  return (
    <ConfirmDialog
      title={t.hr.file.ending.undoTitle}
      text={t.hr.file.ending.undoText}
      detail={end}
      yes={t.hr.file.ending.undo}
      onYes={onYes}
      onClose={props.onClose}
      write={undo}
      messages={messages}
    />
  );
}
