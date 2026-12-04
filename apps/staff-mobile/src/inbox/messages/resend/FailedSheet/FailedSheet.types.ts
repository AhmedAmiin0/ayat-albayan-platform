import type { MessageView } from '@ab/shared';

export interface FailedSheetProps {
  phone: string;
  /** Null hides the sheet. */
  message: MessageView | null;
  onClose: () => void;
  /** A refused action in words, for the chat's notice line. */
  onError: (text: string) => void;
}

export interface FailedActionsProps {
  message: MessageView;
  onRetry: (row: MessageView) => void;
  onByHand: (row: MessageView, url: string) => void;
  onViaWhatsApp: (row: MessageView) => void;
  onSentManually: (row: MessageView) => void;
}
