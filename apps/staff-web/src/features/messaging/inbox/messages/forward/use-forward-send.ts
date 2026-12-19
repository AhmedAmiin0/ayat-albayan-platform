import type { ForwardResponse, MessageView } from '@ab/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { refreshSentLists } from '@/features/messaging/inbox/api/send-cache';
import { forwardAll, requestIdOf } from './forward-send';

interface ForwardSend {
  messages: readonly MessageView[];
  picked: ReadonlyMap<string, string | null>;
  onDone: (res: ForwardResponse, names: ReadonlyMap<string, string | null>) => void;
}

const byTime = (a: MessageView, b: MessageView) =>
  Date.parse(a.created_at) - Date.parse(b.created_at);

/** The messages to the picked chats; a message is part of each key, so no id is ever reused. */
export function useForwardSend({ messages, picked, onDone }: ForwardSend) {
  const queryClient = useQueryClient();
  const ids = useRef(new Map<string, string>());
  const send = useMutation({
    mutationFn: (targets: string[]) =>
      forwardAll(
        messages.toSorted(byTime).map((m) => ({
          messageId: m.id,
          targets,
          clientRequestId: requestIdOf(ids.current, `${m.id}:${targets.join(',')}`),
        })),
      ),
    onSuccess: (res) => {
      onDone(res, picked);
      refreshSentLists(queryClient);
    },
  });
  const submit = () => {
    const targets = [...picked.keys()];
    if (targets.length === 0 || send.isPending) return;
    send.mutate(targets);
  };
  return { send, submit };
}
