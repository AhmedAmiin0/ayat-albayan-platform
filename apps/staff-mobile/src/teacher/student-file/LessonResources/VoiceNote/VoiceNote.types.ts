import type { ChannelRecorder } from '@ab/mobile-kit';

export interface VoiceNoteProps {
  disabled: boolean;
  /** The finished note, still to be read: it may be empty, or a file the phone cannot read. */
  onStop: (note: ChannelRecorder['stop']) => void;
}

export interface VoiceNoteView {
  /** The phone has a recorder (the staff app's media port). */
  supported: boolean;
  recording: boolean;
  denied: boolean;
  toggle: () => void;
  cancel: () => void;
}
