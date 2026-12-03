import type {
  NotificationEntryView,
  NotificationRuleView,
  NotificationsOverview,
  RulePatchInput,
} from '@ab/shared';
import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { t } from '@ab/web-kit';
import { CONFIG_QUERY_KEYS } from '@/lib/settings/query-keys';
import { catalogueKeys } from '@/features/messaging/keys';
import { useRules } from '@/features/messaging/notification-rules/rules-context';
import { failureText } from '@/features/messaging/notification-rules/rule-text';
import {
  patchRule,
  ruleFailure,
  type RuleFailure,
} from '@/features/messaging/notification-rules/rules-api';

/** The answer replaces the row in every cached catalogue, then catalogue and settings refetch. */
function afterSave(client: QueryClient, updated: NotificationEntryView) {
  client.setQueriesData<NotificationsOverview>({ queryKey: catalogueKeys.all }, (old) =>
    old ? { ...old, entries: old.entries.map((e) => (e.key === updated.key ? updated : e)) } : old,
  );
  void client.invalidateQueries({ queryKey: catalogueKeys.all });
  void client.invalidateQueries({ queryKey: CONFIG_QUERY_KEYS.settings });
}

/** One PATCH of a rule; a saved draft (not a switch) is cleared, a failure is announced. */
export function useRuleSend(rule: NotificationRuleView, clearEdits: () => void) {
  const api = useRules();
  const client = useQueryClient();
  const [failure, setFailure] = useState<RuleFailure | null>(null);
  const mutation = useMutation({ mutationFn: patchRule });
  const fail = (error: unknown) => {
    const why = ruleFailure(error);
    setFailure(why);
    if (why !== 'confirmation_required')
      api.announce(`${t.notificationCatalogue.entries[rule.key].name}: ${failureText(why)}`);
  };
  const send = (body: RulePatchInput, onDone?: () => void) => {
    setFailure(null);
    api.announce('');
    mutation.mutate(
      { key: rule.key, body },
      {
        onSuccess: (updated) => {
          afterSave(client, updated);
          if (body.enabled === undefined) clearEdits();
          api.onSaved(t.notificationRules.saved);
          onDone?.();
        },
        onError: fail,
      },
    );
  };
  return { send, failure, setFailure, saving: mutation.isPending };
}
