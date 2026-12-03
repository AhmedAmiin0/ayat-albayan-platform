import { ChatUploadError } from '@/features/messaging/inbox/api/api.files';
import {
  sendErrorCode,
  sendErrorCodeText,
} from '@/features/messaging/inbox/composer/lib/send-error';
import type { CaptionBox, FileSend } from './FileComposer.types';

/** The name the family sees: ≤ 200 characters, keeping the end (the extension). */
export const sentName = (file: File): string => file.name.trim().slice(-200) || file.type;

export const fileErrorText = (e: unknown): string =>
  sendErrorCodeText(e instanceof ChatUploadError ? e.code : sendErrorCode(e));

/** The send body for an uploaded file: the reply link and the caption only when set. */
export function fileBody(s: FileSend, path: string) {
  const text = s.caption.trim();
  const body = {
    phone: s.phone,
    clientRequestId: s.clientRequestId,
    path,
    filename: sentName(s.file),
    ...(s.replyTo ? { replyToMessageId: s.replyTo } : {}),
  };
  return text ? { ...body, caption: text } : body;
}

export function captionBox(error: string | null, errorId: string): CaptionBox {
  const invalid = error ? true : undefined;
  return { 'aria-invalid': invalid, 'aria-describedby': invalid && errorId };
}
