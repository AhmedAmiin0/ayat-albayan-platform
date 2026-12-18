import { threadForwardCalls } from '@ab/client-core';
import type { ForwardResult, MessageView, ThreadForward } from '@ab/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { call } from '@ab/mobile-kit';
import { requestId } from '@/core/lib/http/request-id';
import { refreshInbox } from './inbox-sync';

const forwards = threadForwardCalls(call);

/**
 * POST /threads/forward: one message to 1–5 chats, each answered on its own (sent, or skipped and why).
 * Every chat's cache (the list and the threads, ours too) refetches after.
 */
export function useForward() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: ThreadForward) => forwards.forward(body),
    onSettled: () => refreshInbox(client),
  });
}

/**
 * The clientRequestId of a forward (rule 8): the same message to the same chats again (after an error)
 * reuses it, so a lost answer never sends twice; another pick gets a new one.
 */
export function useForwardId(): (messageId: string, targets: readonly string[]) => string {
  const ids = useRef(new Map<string, string>());
  return (messageId, targets) => {
    const key = JSON.stringify([messageId, targets]);
    const id = ids.current.get(key) ?? requestId();
    ids.current.set(key, id);
    return id;
  };
}

/**
 * Several messages to the same chats: one request per message (the API forwards one), in the
 * order picked, every answer merged. A failure stops there; sending again reuses each id.
 */
export function useForwardMany() {
  const forward = useForward();
  const idFor = useForwardId();
  const send = (messages: readonly MessageView[], targets: readonly string[]) =>
    messages.reduce<Promise<ForwardResult[]>>(
      (done, m) =>
        done.then(async (all) => {
          const clientRequestId = idFor(m.id, targets);
          const body = { messageId: m.id, targets: [...targets], clientRequestId };
          const { results } = await forward.mutateAsync(body);
          return [...all, ...results];
        }),
      Promise.resolve([]),
    );
  return { send, pending: forward.isPending, failed: forward.isError };
}
