import { FORWARD_MAX_TARGETS, type ThreadView } from '@ab/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { t } from '@ab/web-kit';
import { useDebounced } from '@/features/finance/pricing';
import { threadsQuery } from '@/features/messaging/inbox/api/api';
import { forwardMessage } from '@/features/messaging/inbox/api/api.forward';
import { refreshSentLists } from '@/features/messaging/inbox/api/send-cache';
import { forwardListState } from '@/features/messaging/inbox/messages/forward/forward-list-state';
import type { ForwardDialogProps, ForwardDialogState, Picked } from './ForwardDialog.types';
import { togglePicked } from './toggle-picked';

export function useForwardDialog({
  message,
  from,
  onDone,
}: ForwardDialogProps): ForwardDialogState {
  const queryClient = useQueryClient();
  const [q, setQ] = useState('');
  const search = useDebounced(q.trim(), 300);
  const list = useQuery(threadsQuery(search ? { page: 1, q: search } : { page: 1 }));
  const [picked, setPicked] = useState<Picked>(new Map());
  const request = useRef({ key: '', id: '' });
  const send = useMutation({
    mutationFn: forwardMessage,
    onSuccess: (res) => {
      onDone(res, picked);
      refreshSentLists(queryClient);
    },
  });
  const full = picked.size >= FORWARD_MAX_TARGETS;
  const submit = () => {
    const targets = [...picked.keys()];
    if (targets.length === 0 || send.isPending) return;
    // The message is part of the key: an id is never reused for another message (dedup replays it).
    const key = `${message.id}:${targets.join(',')}`;
    if (request.current.key !== key) request.current = { key, id: crypto.randomUUID() };
    send.mutate({ messageId: message.id, targets, clientRequestId: request.current.id });
  };
  const threads = (list.data?.items ?? []).filter((th) => th.phone_e164 !== from);
  const counter = t.inbox.forward.selected
    .replace('{count}', String(picked.size))
    .replace('{max}', String(FORWARD_MAX_TARGETS));
  const state = forwardListState({
    isPending: list.isPending,
    isError: list.isError,
    count: threads.length,
  });
  const toggle = (th: ThreadView) => setPicked(togglePicked(picked, th, full));
  const maxText = t.inbox.forward.max.replace('{max}', String(FORWARD_MAX_TARGETS));
  return { q, setQ, picked, full, threads, state, counter, maxText, toggle, submit, send };
}
