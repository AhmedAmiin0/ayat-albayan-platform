import { EditStaffDialog } from '@/features/people/staff/records/StaffFilePage/EditStaffDialog';
import { EndWorkDialog } from '@/features/people/staff/records/StaffFilePage/EndWorkDialog';
import { UndoEndDialog } from '@/features/people/staff/records/StaffFilePage/UndoEndDialog';
import type { FileDialogsProps } from './FileDialogs.types';

/** The one dialog that is open over the file, if any. */
export function FileDialogs({ person, task, onClose }: FileDialogsProps) {
  return (
    <>
      {task === 'edit' && <EditStaffDialog person={person} onClose={onClose} />}
      {task === 'end' && <EndWorkDialog person={person} onClose={onClose} />}
      {task === 'undo' && <UndoEndDialog personId={person.id} onClose={onClose} />}
    </>
  );
}
