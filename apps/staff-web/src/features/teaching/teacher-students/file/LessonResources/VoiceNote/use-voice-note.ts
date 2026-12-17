import { canRecord, t, useRecorder } from '@ab/web-kit';
import type { VoiceNoteProps, VoiceNoteView } from './VoiceNote.types';

/** The kit's recorder: start, then stop hands the note over (nothing recorded: nothing). */
export function useVoiceNote({ onNote }: VoiceNoteProps): VoiceNoteView {
  const rec = useRecorder();
  const recording = rec.state === 'recording';
  const stop = async () => {
    const note = await rec.stop();
    if (note) onNote(note);
  };
  return {
    words: t.teacherLessonPanel.resources,
    supported: canRecord(),
    recording,
    clock: t.teacherLessonPanel.resources.recording.replace('{s}', String(rec.seconds)),
    denied: rec.state === 'denied',
    toggle: () => void (recording ? stop() : rec.start()),
    cancel: rec.cancel,
  };
}
