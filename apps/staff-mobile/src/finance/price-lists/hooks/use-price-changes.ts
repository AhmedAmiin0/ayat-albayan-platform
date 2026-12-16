import { isStalePriceList, PRICE_CHANGE_KEYS, priceVersionsCalls } from '@ab/client-core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { call } from '@ab/mobile-kit';
import { requestId } from '@/core/lib/http/request-id';
import type { PublishDraft } from './price-changes.types';

const prices = priceVersionsCalls(call);

/** Every price read a publish or a plan change makes stale (versions, plans, quotes, lists). */
function useRefreshPrices() {
  const client = useQueryClient();
  return () =>
    Promise.all(PRICE_CHANGE_KEYS.map((key) => client.invalidateQueries({ queryKey: [...key] })));
}

const noteOf = (text: string): string | null => {
  const note = text.trim();
  return note === '' ? null : note;
};

/**
 * POST /price-lists; one request id per open form, so a retry returns the version it made. A
 * stale form (a newer version came out) reads the versions again, so the next form starts there.
 */
export function usePublishVersion() {
  const refresh = useRefreshPrices();
  const [clientRequestId] = useState(requestId);
  return useMutation({
    mutationFn: ({ data, note, basedOn }: PublishDraft) =>
      prices.publish({ data, note: noteOf(note), clientRequestId, basedOn }),
    onSuccess: refresh,
    onError: (error) => (isStalePriceList(error) ? refresh() : undefined),
  });
}

/** PUT /students/:id/price-plan: the student's next packages use that version. */
export function useChangePlan(studentId: string) {
  const refresh = useRefreshPrices();
  return useMutation({
    mutationFn: (priceListId: string) => prices.changePlan({ studentId, priceListId }),
    onSuccess: refresh,
  });
}
