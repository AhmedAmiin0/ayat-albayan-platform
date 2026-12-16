import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import { deleteErrorText } from '@/ops/meta-apps/meta-apps-words';
import { useRemoveMetaApp } from '@/ops/meta-apps/use-meta-apps';
import type { MetaAppActionsProps } from './MetaAppActions.types';

/**
 * Edit, or delete after an inline confirm. Linked numbers block the delete (the API answers 409),
 * so it is off with its reason; a refusal still stays in the confirm with its reason.
 */
export function useMetaAppActions({ app, onEdit }: MetaAppActionsProps) {
  const [confirming, setConfirming] = useState(false);
  const remove = useRemoveMetaApp(app.id);
  const a = t.metaApps.actions;
  return {
    confirming,
    inUse: app.linked_numbers > 0,
    busy: remove.isPending,
    error: remove.isError ? deleteErrorText(remove.error) : null,
    editLabel: `${a.edit} — ${app.label}`,
    deleteLabel: `${a.delete} — ${app.label}`,
    edit: () => onEdit(app),
    ask: () => setConfirming(true),
    cancel: () => {
      remove.reset();
      setConfirming(false);
    },
    confirm: () => remove.mutate(),
  };
}
