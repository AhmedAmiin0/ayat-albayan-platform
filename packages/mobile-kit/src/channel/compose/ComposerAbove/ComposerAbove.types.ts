import type { ChannelMessageView } from '@ab/shared';

export interface ComposerAboveProps {
  /** A refusal or a failure in words, or null. */
  problem: string | null;
  uploading: boolean;
  recording: boolean;
  /** The message being answered: its quote bar with ✕. */
  replyTo: ChannelMessageView | null;
  onCancelReply: () => void;
}
