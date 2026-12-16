import type { MetaAppView } from '@ab/shared';
import { useId, useState } from 'react';
import { t } from '@ab/web-kit';
import { metaAppErrorText } from '@/features/messaging/numbers/meta-apps/meta-app-errors';
import { deleteMetaApp } from '@/features/messaging/numbers/meta-apps/meta-apps-api';
import { useNumbersMutation } from '@/features/messaging/numbers/use-numbers-mutation';

export function useMetaAppActions(view: MetaAppView) {
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const remove = useNumbersMutation(deleteMetaApp, { onDone: () => setDeleting(false) });
  const hintId = useId();
  const inUse = view.linked_numbers > 0;
  const startDeleting = () => {
    remove.reset();
    setDeleting(true);
  };
  return {
    editing,
    startEditing: () => setEditing(true),
    stopEditing: () => setEditing(false),
    deleting,
    /** The secrets' own buttons also read delete: this one names the app it deletes. */
    deleteLabel: `${t.metaApps.actions.delete}: ${view.label}`,
    /** Linked numbers block the delete (the API answers 409); the hint says so before a click. */
    inUse,
    hintId,
    describedBy: inUse ? hintId : undefined,
    startDeleting,
    stopDeleting: () => setDeleting(false),
    remove: () => remove.mutate(view.id),
    removing: remove.isPending,
    removeError: remove.isError
      ? metaAppErrorText(remove.error, t.metaApps.errors.deleteFailed)
      : null,
  };
}
