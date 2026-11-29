import { INTEGRATION_GROUPS, type IntegrationConfigItem, type IntegrationGroup } from '@ab/catalog';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { use, useState } from 'react';
import { t } from '@ab/web-kit';
import { stripeFeatureQuery } from '@/features/sales/payment-links';
import { sendGateQuery } from '@/features/messaging/messaging';
import {
  integrationsQuery,
  putIntegrationValues,
} from '@/features/platform/integrations/integrations-api';
import {
  changesOf,
  draftOf,
  emptiesAllowList,
  invalidKeys,
  matchesIntegration,
} from '@/features/platform/integrations/integrations-form';
import {
  heldDraftOf,
  IntegrationDraftsContext,
  type IntegrationDrafts,
} from '@/features/platform/integrations/drafts';
import type { IntegrationsFormProps } from './IntegrationsForm.types';

type IntegrationKeys = ReadonlySet<IntegrationConfigItem['key']>;

const isShown = (shown: readonly IntegrationGroup[] | undefined, group: IntegrationGroup) =>
  shown?.includes(group) ?? true;

const groupRows = (visible: readonly IntegrationConfigItem[]) =>
  INTEGRATION_GROUPS.map((group) => ({
    group,
    rows: visible.filter((i) => i.group === group),
  })).filter((g) => g.rows.length > 0);

// The PUT answers with every key; drafts held for another panel on the same holder stay held.
function dropSavedDrafts(
  held: IntegrationDrafts,
  saved: IntegrationConfigItem[],
  own: IntegrationKeys,
) {
  const mine = saved.filter((i) => own.has(i.key));
  held.putPlain(mine, draftOf(mine));
}

interface SaveOptions {
  onSaved: (data: IntegrationConfigItem[]) => void;
  onNote: (message: string) => void;
}

function useSaveValues({ onSaved, onNote }: SaveOptions) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: putIntegrationValues,
    onSuccess: (data) => {
      queryClient.setQueryData(integrationsQuery.queryKey, data);
      onSaved(data);
      onNote(t.integrations.saved);
      // The chip and the gate note read GET /messages/gate (configured? allow-list?): ask again.
      void queryClient.invalidateQueries({ queryKey: sendGateQuery.queryKey });
      // Refreshes the payment buttons now rather than after 5 minutes.
      void queryClient.invalidateQueries({ queryKey: stripeFeatureQuery.queryKey });
    },
  });
}

export function useIntegrationsForm({
  items,
  query,
  onNote,
  shown,
  onReveal,
}: IntegrationsFormProps) {
  const held = use(IntegrationDraftsContext);
  const draft = heldDraftOf(items, held.values);
  const [invalid, setInvalid] = useState<ReadonlySet<string>>(new Set());
  const [confirming, setConfirming] = useState(false);
  const save = useSaveValues({
    onSaved: (data) => {
      dropSavedDrafts(held, data, new Set(items.map((i) => i.key)));
      setConfirming(false);
    },
    onNote,
  });
  const changes = changesOf(items, draft);
  const revealFirstHidden = (bad: readonly string[]) =>
    items
      .filter((i) => bad.includes(i.key) && !isShown(shown, i.group))
      .slice(0, 1)
      .forEach((i) => onReveal?.(i.group));
  const ask = () => {
    save.reset(); // an earlier failure must not greet the new question
    setConfirming(true);
  };
  const submit = () => {
    const bad = invalidKeys(changes);
    setInvalid(new Set(bad));
    revealFirstHidden(bad);
    if (bad.length > 0 || Object.keys(changes).length === 0) return;
    if (emptiesAllowList(changes)) ask();
    else save.mutate(changes);
  };
  const visible = items.filter((i) => isShown(shown, i.group) && matchesIntegration(i.key, query));
  return {
    draft,
    invalid,
    save,
    confirming,
    close: () => setConfirming(false),
    changes,
    submit,
    hasChanges: Object.keys(changes).length > 0,
    groups: groupRows(visible),
    onDraft: (next: typeof draft) => held.putPlain(items, next),
  };
}
