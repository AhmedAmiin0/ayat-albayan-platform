import type { MessageView } from '@ab/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { MouseEvent } from 'react';
import { errorCode } from '@/features/teaching/schedule';
import { handOffMessage, markSentManually, retryMessage } from '@/features/messaging/inbox/api/api';
import { refreshAnchored } from '@/features/messaging/inbox/api/anchored';
import { rereadSentChat, showAnswer } from '@/features/messaging/inbox/api/send-cache';
import { isHandedOff } from '@/features/messaging/inbox/messages/lib/message-notes';

function useActionMutations(m: MessageView) {
  const queryClient = useQueryClient();
  const answered = (row: MessageView) => {
    showAnswer(queryClient, row);
    return refreshAnchored(queryClient, m.phone_e164);
  };
  // A refused hand-off: the sender claimed the row meanwhile, so the chat reads its real state.
  const refused = () =>
    Promise.all([
      rereadSentChat(queryClient, m.phone_e164),
      refreshAnchored(queryClient, m.phone_e164),
    ]);
  const retry = useMutation({ mutationFn: retryMessage, onSuccess: answered });
  const handOff = useMutation({
    mutationFn: handOffMessage,
    onSuccess: answered,
    onError: refused,
  });
  const manual = useMutation({ mutationFn: markSentManually, onSuccess: answered });
  return { retry, handOff, manual };
}

/** WhatsApp opens only once the server holds the row, so it is never sent twice (R-MSG-03). */
export function useMessageActions(m: MessageView) {
  const { retry, handOff, manual } = useActionMutations(m);
  const asking = isHandedOff(m);
  const sendByHand = (e: MouseEvent<HTMLAnchorElement>) => {
    if (asking || !m.click_to_chat) return; // already held: the link just opens WhatsApp again
    e.preventDefault();
    const link = m.click_to_chat;
    // Opened now, inside the click: a tab opened after the request would be popup-blocked.
    const tab = window.open('', '_blank');
    if (tab) tab.opener = null;
    void handOff.mutateAsync(m.id).then(
      () => (tab ? tab.location.replace(link) : window.open(link, '_blank', 'noreferrer')),
      () => tab?.close(),
    );
  };
  return {
    retry,
    manual,
    asking,
    sendByHand,
    busy: retry.isPending || manual.isPending,
    failed: retry.isError || manual.isError || handOff.isError,
    sending: errorCode(handOff.error) === 'not_manual',
  };
}
