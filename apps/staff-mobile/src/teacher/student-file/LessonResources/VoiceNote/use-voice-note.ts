import { useState } from 'react';
import { useStaffChannelMedia } from '@/student-file';
import type { VoiceNoteProps, VoiceNoteView } from './VoiceNote.types';

/** The chat's microphone for a lesson note: start (permission asked), stop hands it over. */
export function useVoiceNote({ onNote }: VoiceNoteProps): VoiceNoteView {
  const recorder = useStaffChannelMedia().recorder;
  const [recording, setRecording] = useState(false);
  const [denied, setDenied] = useState(false);
  const start = async () => {
    const ok = (await recorder?.start()) ?? false;
    setRecording(ok);
    setDenied(!ok);
  };
  const stop = async () => {
    setRecording(false);
    const note = await recorder?.stop();
    if (note) onNote(note);
  };
  return {
    supported: recorder !== undefined,
    recording,
    denied,
    toggle: () => void (recording ? stop() : start()),
    cancel: () => {
      recorder?.cancel();
      setRecording(false);
    },
  };
}
