import type { t } from '@ab/web-kit';
import type { ChannelFileToSend } from '@ab/client-core';

export interface VoiceNoteProps {
  disabled: boolean;
  onNote: (note: ChannelFileToSend) => void;
}

export interface VoiceNoteView {
  /** The words this block reads (ar.json / en.json). */
  words: typeof t.teacherLessonPanel.resources;
  /** This browser can record (a microphone and MediaRecorder). */
  supported: boolean;
  recording: boolean;
  /** «Recording… 12 s». */
  clock: string;
  denied: boolean;
  toggle: () => void;
  cancel: () => void;
}
