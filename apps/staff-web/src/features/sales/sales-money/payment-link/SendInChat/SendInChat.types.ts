export interface LinkChat {
  phone: string;
  /** A text may go in this chat now (useMaySend). */
  canSend: boolean;
}

export interface SendInChatProps {
  /** Null outside a chat: nothing to send into. */
  chat: LinkChat | null;
  text: string;
  onSent: () => void;
}
