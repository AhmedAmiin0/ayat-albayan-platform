import { mappedRouteForm } from '@ab/client-core';
import { priceListRoutes, type PublishPriceList } from '@ab/shared';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { t, useAppForm } from '@ab/web-kit';
import { priceVersionCalls } from '@/features/finance/price-versions/api';
import { draftIssues, draftOf, noteOf, tableOf } from '@/features/finance/price-versions/price-draft';
import type { PriceDraft } from '@/features/finance/price-versions/price-draft';
import { priceRows } from '@/features/finance/price-versions/price-rows';
import { usePriceChange } from '@/features/finance/price-versions/use-price-change';
import { versionText } from '@/features/finance/price-versions/version-text';
import { draftMessages, priceInput } from './new-version-form.helpers';
import type { NewVersionFormProps } from './NewVersionForm.types';

/**
 * The draft is checked, then held for the confirmation; only the confirmation publishes. One
 * request id per draft, so a retry after a lost reply returns the version it made (rule 8).
 */
export function useNewVersionForm({ source, onPublished }: NewVersionFormProps) {
  const [clientRequestId] = useState(() => crypto.randomUUID());
  const [ready, setReady] = useState<PublishPriceList | null>(null);
  const refresh = usePriceChange();
  const publish = useMutation({
    mutationFn: priceVersionCalls.publish,
    onSuccess: async (made) => {
      await refresh();
      onPublished(made);
    },
  });
  const defaultValues: PriceDraft = { data: draftOf(source.data), note: '' };
  const form = useAppForm(
    mappedRouteForm({
      route: priceListRoutes.publish,
      defaultValues,
      check: (v) => draftIssues(source.data, v.data),
      toBody: (v) => ({
        data: tableOf(source.data, v.data),
        note: noteOf(v.note),
        clientRequestId,
      }),
      send: (body) => {
        setReady(body);
        return Promise.resolve();
      },
    }),
  );
  return {
    form,
    rows: priceRows(source.data),
    next: source.version + 1,
    title: versionText(t.priceVersions.draftTitle, source.version + 1),
    messages: draftMessages(),
    priceInput,
    confirming: ready !== null,
    busy: publish.isPending,
    failed: publish.isError,
    confirm: () => ready && publish.mutate(ready),
    back: () => {
      setReady(null);
      publish.reset();
    },
  };
}
