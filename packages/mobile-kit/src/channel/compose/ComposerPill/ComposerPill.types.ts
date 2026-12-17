import type { RefObject } from 'react';
import type { TextInput } from 'react-native';

export interface ComposerPillProps {
  input: RefObject<TextInput | null>;
  text: string;
  onText: (text: string) => void;
  onSelection: (selection: { start: number; end: number }) => void;
  /** The emoji panel is open: its button goes back to the keyboard. */
  emoji: boolean;
  onEmoji: () => void;
  /** The box takes the focus: the emoji panel gives way to the keyboard. */
  onFocus: () => void;
  /** A voice note is being recorded, and its clock: the recording bar instead. */
  recording: boolean;
  recordedMs: number;
  onCancelRecording: () => void;
  /** Absent where the app picks no files. */
  onAttach?: () => void;
}
