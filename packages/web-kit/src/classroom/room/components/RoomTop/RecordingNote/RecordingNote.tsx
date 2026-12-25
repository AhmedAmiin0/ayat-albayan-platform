import { RecordingOffAlert } from '@ab/web-kit/classroom/recordings/RecordingsPanel';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { RecordingNoteProps } from './RecordingNote.types';

/** Why this room is not recorded; no alert on Agora, where no setting would change it. */
export function RecordingNote({ join }: RecordingNoteProps) {
  if (join.recording !== 'off') return null;
  if (!join.agora) return <RecordingOffAlert />;
  return (
    <p role="note" className="text-xs text-ink-2">
      {t.classroom.recordings.onAgora}
    </p>
  );
}
