import type { CopyRequest } from '@/inbox/messages/copy-download/chat-tools';

export interface CopySheetProps {
  /** What to copy; null hides the sheet. */
  request: CopyRequest | null;
  onClose: () => void;
}
