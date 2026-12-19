import type { ComposerTab } from '@ab/mobile-kit';
import type { ThreadView } from '@ab/shared';
import type { VoiceUi } from '@/inbox/composer/voice/use-voice';

export interface ComposerBoxProps {
  phone: string;
  /** The chat: its reply window and the name over the full-screen editor. */
  thread: ThreadView | null;
  text: string;
  onText: (text: string) => void;
  /** The box lost focus (a tap on the chat): closes the «/» list. */
  onLeave?: (() => void) | undefined;
  /** Staff (not a teacher): quick replies, the paperclip, the camera and the price tag. */
  staff: boolean;
  onTemplate: () => void;
  /** Tried after the 24 h window: a plain, not highlighted, template icon. */
  quietTemplate?: boolean;
  onReplies: () => void;
  /** Absent means no price tag in the tools row. */
  onQuote?: (() => void) | undefined;
  onFileError: (message: string | null) => void;
  /** A staged file means the round button sends, never records. */
  staged: boolean;
  onSend: () => void;
  /** One send at a time. */
  sending: boolean;
  blocked?: boolean;
  /** The write modes over the box (reply, internal note); none: no tab row. */
  tabs?: readonly ComposerTab[] | undefined;
}

export interface Voice {
  ui: VoiceUi | null;
  inCall: boolean;
}

export interface ComposerRowProps {
  p: ComposerBoxProps;
  voice: Voice;
}

export interface ComposerToolsProps {
  p: ComposerBoxProps;
  onEmoji: () => void;
}

export interface CameraButtonProps {
  phone: string;
  onError: (message: string | null) => void;
}

/** The round button: the held microphone, else send (the text, or the recording). */
export interface RoundSlotProps {
  mic: VoiceUi | null;
  disabled: boolean;
  onSend: () => void;
}

export interface WindowHintProps {
  thread: ThreadView | null;
}
