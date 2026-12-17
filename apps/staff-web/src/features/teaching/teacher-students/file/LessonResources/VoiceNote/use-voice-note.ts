import { useState } from 'react';
import { canRecord, t, useRecorder } from '@ab/web-kit';
import type { VoiceNoteProps, VoiceNoteView } from './VoiceNote.types';

const r = t.teacherLessonPanel.resources;

/**
 * The kit's recorder: start, then stop hands the note over (nothing recorded: nothing). Only the
 * start and the stop are announced; the running seconds are not.
 */
export function useVoiceNote({ onNote }: VoiceNoteProps): VoiceNoteView {
  const rec = useRecorder();
  const [ended, setEnded] = useState(false);
  const recording = rec.state === 'recording';
  const stop = async () => {
    setEnded(true);
    const note = await rec.stop();
    if (note) onNote(note);
  };
  const start = () => {
    setEnded(false);
    void rec.start();
  };
  const afterwards = ended ? r.recordStopped : '';
  return {
    words: r,
    supported: canRecord(),
    recording,
    clock: r.recording.replace('{s}', String(rec.seconds)),
    announce: recording ? r.recordStarted : afterwards,
    denied: rec.state === 'denied',
    toggle: () => (recording ? void stop() : start()),
    cancel: () => {
      setEnded(true);
      rec.cancel();
    },
  };
}
