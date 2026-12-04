import type { PillProps } from '@/inbox/composer/pill/ComposerPill';
import type { VoiceUi } from '@/inbox/composer/voice/use-voice';

export interface OpenRowProps extends PillProps {
  /** A staged file means the round button sends, never records. */
  staged: boolean;
  onSend: () => void;
  /** One send at a time. */
  sending: boolean;
  blocked?: boolean;
}

export interface RowProps {
  p: OpenRowProps;
  ui: VoiceUi | null;
  inCall: boolean;
}

export interface SendActionProps {
  p: OpenRowProps;
  recording: VoiceUi | null;
}
