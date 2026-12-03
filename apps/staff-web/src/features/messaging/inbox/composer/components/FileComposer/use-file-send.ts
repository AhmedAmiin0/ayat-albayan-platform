import { apiErrorCode } from '@ab/client-core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { sendFile, uploadChatFile } from '@/features/messaging/inbox/api/api.files';
import { rereadSentChat, showAnswer } from '@/features/messaging/inbox/api/send-cache';
import { sendStart, settleOwnSend } from '@/features/messaging/inbox/composer/lib/send-start';
import { fileBody } from './file-send';
import type { FileSend, FileSendHooks } from './FileComposer.types';

export function useFileSend({ phone, replyDone, onDone }: FileSendHooks) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ['inbox-send', phone],
    mutationFn: async (s: FileSend) => {
      const path = await uploadChatFile({
        phone: s.phone,
        requestId: s.clientRequestId,
        file: s.file,
      });
      return sendFile(fileBody(s, path));
    },
    onMutate: sendStart,
    onSuccess: (view, s, start) => {
      settleOwnSend(s.phone, view.id, start);
      if (s.replyTo) replyDone(s.replyTo);
      onDone();
      showAnswer(queryClient, view);
    },
    onError: async (e) => {
      // The window may have closed since the page loaded: refetch so the composer switches.
      if (apiErrorCode(e) === 'session_closed') await rereadSentChat(queryClient, phone);
    },
  });
}
