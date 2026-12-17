import { CHAT_FILE_MIMES, chatFileProblem, type MessageView } from '@ab/shared';
import { chatFileCalls, UploadError } from '@ab/client-core';
import { type QueryClient, useMutation, useQueryClient } from '@tanstack/react-query';
import { t, call } from '@ab/mobile-kit';
import { signedUpload } from '@/core/lib/http/upload-slot';
import { markOwnSend } from '@/inbox/thread/anchor/own-send';
import { sendError } from '@/inbox/messages/hooks/message-text';
import { touchInbox } from '@/inbox/thread/hooks/inbox-sync';
import { refreshSent } from '@/inbox/thread/hooks/use-thread';
import {
  appendMessage,
  removeMessage,
  type ThreadCache,
  threadKey,
} from '@/inbox/thread/hooks/thread-cache';
import type { ChatFileErrorCode, SendFileInput } from './send-file.types';

// The assistant sends a photo or a PDF from the chat, inside the 24 h
// window: the API signs an upload into wa-media, then queues the file as her message.

const chatFiles = chatFileCalls(call);

/** A refusal before or during the upload, as inbox.error.<code>. */
export class ChatFileError extends Error {
  readonly code: ChatFileErrorCode;
  constructor(code: ChatFileErrorCode) {
    super(code);
    this.code = code;
  }
}

/**
 * Checked here first (chatFileProblem, as the API does), then POST …/file-upload-url, the signed
 * upload (as assistants/upload-receipt.ts) and POST …/file with no caption. Resolves the API's row.
 */
export async function sendChatFile({
  phone,
  file,
  id,
  maxBytes,
  replyToMessageId,
}: SendFileInput): Promise<MessageView> {
  const problem = chatFileProblem({ mime: file.mime, size: file.size, maxBytes }, CHAT_FILE_MIMES);
  const mime = CHAT_FILE_MIMES.find((m) => m === file.mime);
  if (problem || !mime) throw new ChatFileError(problem ?? 'file_type');
  const params = { phone };
  const upload = { clientRequestId: id, mime, size: file.size };
  const sign = () => chatFiles.uploadUrl({ params, body: upload });
  const path = await signedUpload({ sign, file: { body: file.bytes, contentType: file.mime } });
  const reply = replyToMessageId ? { replyToMessageId } : {};
  const body = { clientRequestId: id, path, filename: file.filename, ...reply };
  return chatFiles.send({ params, body });
}

/**
 * sendChatFile as a mutation: the API's row joins the thread at once, then it refetches (a
 * text send).
 */
export function useSendFile(phone: string) {
  const client = useQueryClient();
  return useMutation({ mutationFn: sendChatFile, ...fileSendSteps(client, phone) });
}

/**
 * A chat file send's cache steps (this chat's file, a saved reply's file): a send from this device
 * (an anchored window goes live, docs/37), the API's row in the thread, then the refetch. The
 * send is done once the API queued the row: the refetch is not awaited, as a slow line would hold
 * the send's spinner for every loaded page it reads again.
 */
export function fileSendSteps(client: QueryClient, phone: string) {
  const add = (row: MessageView) => (old: ThreadCache | undefined) =>
    appendMessage(removeMessage(old, row.id), row);
  return {
    onMutate: () => markOwnSend(phone),
    onSuccess: async (row: MessageView) => {
      client.setQueryData<ThreadCache>(threadKey(phone), add(row));
      await touchInbox(client, row);
    },
    onSettled: () => {
      void refreshSent(client, phone);
    },
  };
}

/** A refused file's own code (inbox.error.<code>); null for anything else. */
export const fileRefusalCode = (error: unknown): ChatFileErrorCode | null =>
  error instanceof ChatFileError || error instanceof UploadError ? error.code : null;

/** inbox.error.<code> for a refused file, as sendError does for the API's codes. */
export function fileError(error: unknown): string {
  const code = fileRefusalCode(error);
  return code ? t.inbox.error[code] : sendError(error);
}
