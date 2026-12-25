import { useState } from 'react';
import { useStaffChannelMedia } from '@/student-file';
import type { VoiceNoteProps, VoiceNoteView } from './VoiceNote.types';

/** The chat's microphone for a lesson note: start (permission asked), stop hands it over. */
export function useVoiceNote({ onStop }: VoiceNoteProps): VoiceNoteView {
  const recorder = useStaffChannelMedia().recorder;
  const [recording, setRecording] = useState(false);
  const [denied, setDenied] = useState(false);
  const start = async () => {
    const ok = (await recorder?.start()) ?? false;
    setRecording(ok);
    setDenied(!ok);
  };
  const stop = () => {
    setRecording(false);
    if (recorder) onStop(recorder.stop);
  };
  return {
    supported: recorder !== undefined,
    recording,
    denied,
    toggle: recording ? stop : () => void start(),
    cancel: () => {
      recorder?.cancel();
      setRecording(false);
    },
  };
}
