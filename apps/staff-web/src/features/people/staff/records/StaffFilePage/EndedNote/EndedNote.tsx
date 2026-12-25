import { Button, t } from '@ab/web-kit';
import { OpenItems } from '@/features/people/staff/records/StaffFilePage/OpenItems';
import { endedText } from './ended-note.helpers';
import type { EndedNoteProps } from './EndedNote.types';

/** The work has an end: when, why, what is still open, and the way back. */
export function EndedNote({ person, onUndo }: EndedNoteProps) {
  const text = endedText(person);
  if (text === null) return null;
  return (
    <div className="mb-4 grid gap-3 rounded-md bg-act-soft px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="text-sm font-semibold text-act">{text}</p>
        {onUndo && (
          <Button variant="secondary" size="sm" onClick={onUndo}>
            {t.hr.file.ending.undo}
          </Button>
        )}
      </div>
      {onUndo && <OpenItems person={person} quiet />}
    </div>
  );
}
