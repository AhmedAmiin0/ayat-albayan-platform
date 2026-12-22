import { lessonRatingCalls } from '@ab/client-core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { call } from '@ab/mobile-kit';
import { requestId } from '@/core/lib/http/request-id';
import { refreshInbox } from '@/inbox/thread/hooks/inbox-sync';
import { markOwnSend } from '@/inbox/thread/anchor/own-send';
import type { RatingSend } from '@/inbox/rating/rating-send.types';

const ratings = lessonRatingCalls(call);

interface Attempt {
  phone: string;
  id: string;
}

/**
 * Lives beside the sheet, not in it: Android unmounts a closed sheet's content, and the request id
 * is the server's dedup key (rule 8), so a reopened sheet must not mint a second one.
 */
export function useRatingSheet(phone: string | null): RatingSend {
  const client = useQueryClient();
  const attempt = useRef<Attempt | null>(null);
  const send = useMutation({
    mutationFn: (to: Attempt) => ratings.send({ phone: to.phone }, { clientRequestId: to.id }),
    onMutate: (to) => markOwnSend(to.phone),
    onSuccess: (row, to) => {
      // A row Meta refused is a finished attempt: asking again is a new one.
      const refused = row.status === 'failed' && attempt.current?.id === to.id;
      attempt.current = refused ? null : attempt.current;
      void refreshInbox(client, to.phone);
    },
  });
  const mine = phone !== null && send.variables?.phone === phone;
  const attemptFor = (to: string): Attempt => {
    const kept = attempt.current?.phone === to ? attempt.current : null;
    attempt.current = kept ?? { phone: to, id: requestId() };
    return attempt.current;
  };
  return {
    pending: mine && send.isPending,
    row: mine ? send.data : undefined,
    error: mine ? send.error : null,
    send: () => phone !== null && send.mutate(attemptFor(phone)),
    reset: () => send.reset(),
  };
}
