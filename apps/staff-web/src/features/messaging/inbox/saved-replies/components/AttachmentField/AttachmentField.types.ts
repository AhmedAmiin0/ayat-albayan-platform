import type { SavedReplyAttachment } from '@ab/shared';
import type { ChangeEvent, RefObject } from 'react';
import type { DraftFile } from '@/features/messaging/inbox/saved-replies/lib/reply-draft';

export interface AttachmentFieldProps {
  file: DraftFile;
  onChange: (file: DraftFile) => void;
  /** An upload is running, so saving waits for it. */
  onBusy: (busy: boolean) => void;
}

export interface AttachmentFieldState {
  input: RefObject<HTMLInputElement | null>;
  shown: SavedReplyAttachment | null;
  error: string | null;
  uploading: boolean;
  pickLabel: string;
  onPick: (e: ChangeEvent<HTMLInputElement>) => void;
}
