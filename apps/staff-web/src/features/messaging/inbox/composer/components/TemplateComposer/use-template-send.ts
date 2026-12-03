import { useMutation, useQueryClient } from '@tanstack/react-query';
import { sendTemplate } from '@/features/messaging/inbox/api/api';
import { showAnswer } from '@/features/messaging/inbox/api/send-cache';
import { sendStart, settleOwnSend } from '@/features/messaging/inbox/composer/lib/send-start';

/** A sent template clears the pick and tells the reopen dialog which key went. */
export function useTemplateSend(done: (key: string) => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: sendTemplate,
    onMutate: sendStart,
    onSuccess: (view, sent, start) => {
      settleOwnSend(sent.phone, view.id, start);
      done(sent.key);
      showAnswer(queryClient, view);
    },
  });
}
