import type { ChannelPickedFile } from '@ab/mobile-kit';

export interface VoiceNoteProps {
  disabled: boolean;
  onNote: (note: ChannelPickedFile) => void;
}

export interface VoiceNoteView {
  /** The phone has a recorder (the staff app's media port). */
  supported: boolean;
  recording: boolean;
  denied: boolean;
  toggle: () => void;
  cancel: () => void;
}
