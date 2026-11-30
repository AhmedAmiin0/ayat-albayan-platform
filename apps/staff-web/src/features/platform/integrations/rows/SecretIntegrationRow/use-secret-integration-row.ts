import { integrationSecretCheck, isIntegrationSecretKey } from '@ab/catalog';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { t } from '@ab/web-kit';
import { use, useState } from 'react';
import { stripeFeatureQuery } from '@/features/sales/payment-links';
import { sendGateQuery } from '@/features/messaging/messaging';
import {
  clearIntegrationSecret,
  integrationsQuery,
  putIntegrationSecret,
} from '@/features/platform/integrations/integrations-api';
import { integrationText } from '@/features/platform/integrations/integrations-form';
import { IntegrationDraftsContext } from '@/features/platform/integrations/drafts';
import type { SecretIntegrationRowProps } from './SecretIntegrationRow.types';

const s = t.integrations;

const secretAccepts = (key: string, typed: string): boolean =>
  isIntegrationSecretKey(key) && integrationSecretCheck(key).safeParse(typed).success;

export function useSecretIntegrationRow({ item, onNote }: SecretIntegrationRowProps) {
  const queryClient = useQueryClient();
  const held = use(IntegrationDraftsContext);
  const value = held.values[item.key] ?? '';
  const setValue = (next: string) => held.put(item.key, next === '' ? null : next);
  const [confirming, setConfirming] = useState(false);
  const done = (data: unknown, message: string) => {
    if (Array.isArray(data)) queryClient.setQueryData(integrationsQuery.queryKey, data);
    else void queryClient.invalidateQueries({ queryKey: integrationsQuery.queryKey });
    // A token decides «configured».
    void queryClient.invalidateQueries({ queryKey: sendGateQuery.queryKey });
    // A Stripe key decides whether online payment is ready (GET /stripe/feature).
    void queryClient.invalidateQueries({ queryKey: stripeFeatureQuery.queryKey });
    onNote(message);
  };
  const save = useMutation({
    mutationFn: putIntegrationSecret,
    onSuccess: (data) => {
      setValue('');
      done(data, s.secretStored);
    },
  });
  const clear = useMutation({
    mutationFn: clearIntegrationSecret,
    onSuccess: (data) => {
      setConfirming(false);
      done(data, s.secretCleared);
    },
  });
  const typed = value.trim();
  const invalid = typed !== '' && !secretAccepts(item.key, typed);
  const words = integrationText(item.key);
  const secretKey = isIntegrationSecretKey(item.key) ? item.key : null;
  return {
    secretKey,
    value,
    setValue,
    typed,
    invalid,
    words,
    save,
    clear,
    confirming,
    setConfirming,
  };
}
