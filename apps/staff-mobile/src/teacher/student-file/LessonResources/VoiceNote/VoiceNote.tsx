import { Button, ErrorLine, t } from '@ab/mobile-kit';
import type { VoiceNoteProps } from './VoiceNote.types';
import { useVoiceNote } from './use-voice-note';

/** A voice note for the lesson: one button starts, the same one stops and saves. */
export function VoiceNote(p: VoiceNoteProps) {
  const v = useVoiceNote(p);
  if (!v.supported) return null;
  return (
    <>
      <Button
        label={
          v.recording ? t.teacherLessonPanel.resources.stop : t.teacherLessonPanel.resources.record
        }
        variant="secondary"
        disabled={p.disabled}
        onPress={v.toggle}
      />
      {v.recording ? (
        <Button
          label={t.teacherLessonPanel.resources.cancelRecord}
          variant="ghost"
          onPress={v.cancel}
        />
      ) : null}
      {v.denied ? <ErrorLine message={t.teacherLessonPanel.resources.micDenied} /> : null}
    </>
  );
}
