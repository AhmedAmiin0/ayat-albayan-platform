import type { RefObject, SubmitEvent } from 'react';

export interface FileComposerProps {
  phone: string;
  /** Picked by AttachButton; held by ComposerPhone only, never in the draft store. */
  file: File;
  onDone: () => void;
}

export interface FileSend {
  phone: string;
  clientRequestId: string;
  file: File;
  caption: string;
  replyTo?: string | undefined;
}

export interface FileSendHooks {
  phone: string;
  replyDone: (id: string) => void;
  onDone: () => void;
}

export interface CaptionBox {
  'aria-invalid': true | undefined;
  'aria-describedby': string | undefined;
}

export interface FileComposerState {
  captionBox: RefObject<HTMLInputElement | null>;
  caption: string;
  setCaption: (caption: string) => void;
  pending: boolean;
  error: string | null;
  errorId: string;
  box: CaptionBox;
  onSubmit: (e: SubmitEvent<HTMLFormElement>) => void;
}
