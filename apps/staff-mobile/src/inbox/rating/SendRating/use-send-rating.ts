import { templateCatalogRoutes } from '@ab/shared';
import { lessonRatingCalls } from '@ab/client-core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { usePermissions, pathKey, call } from '@ab/mobile-kit';
import { requestId } from '@/core/lib/http/request-id';
import { adminTemplates } from '@/inbox/composer/templates';
import { refreshInbox } from '@/inbox/thread/hooks/inbox-sync';
import { markOwnSend } from '@/inbox/thread/anchor/own-send';
import { ratingApproved, ratingDone, ratingError, ratingNotes } from '@/inbox/rating/rating-words';
import type { RatingThread } from './SendRating.types';

const ratings = lessonRatingCalls(call);

/** Idempotent: one request id per confirmed attempt kept across retries (rule 8). */
export function useSendRating(thread: RatingThread) {
  const client = useQueryClient();
  const allowed = usePermissions()('feedback.write');
  const guardian = !!thread.guardian_id && allowed;
  const [asking, setAsking] = useState(false);
  const templates = useQuery({
    queryKey: pathKey(templateCatalogRoutes.list.path),
    queryFn: adminTemplates.list,
    enabled: guardian,
  });
  const id = useRef(requestId());
  const send = useMutation({
    mutationFn: () => ratings.send({ phone: thread.phone_e164 }, { clientRequestId: id.current }),
    onMutate: () => markOwnSend(thread.phone_e164),
    onSuccess: (row) => {
      // A row Meta refused is a finished attempt: asking again is a new one.
      if (row.status === 'failed') id.current = requestId();
      void refreshInbox(client, thread.phone_e164);
    },
    onSettled: () => setAsking(false),
  });
  const approved = ratingApproved(templates.data);
  const notes = ratingNotes(templates.isSuccess, approved, ratingDone(send.data));
  return {
    guardian,
    asking,
    send,
    name: thread.display_name ?? thread.phone_e164,
    canAsk: approved && notes.sent === null,
    notes: {
      ...notes,
      templatesFailed: templates.isError,
      sendError: send.isError ? ratingError(send.error) : null,
    },
    ask: () => {
      send.reset();
      setAsking(true);
    },
    cancel: () => !send.isPending && setAsking(false),
  };
}
