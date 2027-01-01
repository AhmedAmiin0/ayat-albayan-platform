import { usedBeforeEditOffered } from '@ab/shared';
import type { SubscriptionStatus } from '@ab/catalog';
import { riyadhToday } from '@ab/time';
import { useState } from 'react';
import { Button, Toast, t } from '@ab/web-kit';
import { usePermissions } from '@/features/people/auth';
import { EditUsedBeforeDialog } from '@/features/finance/subscriptions/used-before/EditUsedBeforeDialog';

/** What the card knows of the package: enough to offer the edit (the dialog reads the rest). */
export interface UsedBeforePackage {
  id: string;
  status: SubscriptionStatus | null;
  /** YYYY-MM-DD: a count > 0 only with a start before today (the create's rule). */
  starts_on: string;
  lessons_used_before?: number | undefined;
}

export interface EditUsedBeforeActionProps {
  pkg: UsedBeforePackage;
}

/** Needs subscriptions.edit_terms; never on a cancelled package or a future start at zero. */
export function EditUsedBeforeAction({ pkg }: EditUsedBeforeActionProps) {
  const allowed = usePermissions().can('subscriptions.edit_terms');
  // The package the dialog was opened for: `pkg` may be another one after a new balance read.
  const [editing, setEditing] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const saved = () => {
    setEditing(null);
    setToast(t.salesMoney.usedBeforeEdit.saved);
  };
  const offered = usedBeforeEditOffered({
    cancelled: pkg.status === 'cancelled',
    pastStart: pkg.starts_on < riyadhToday(),
    current: pkg.lessons_used_before ?? 0,
  });
  return (
    <>
      {allowed && offered && (
        <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(pkg.id)}>
          {t.salesMoney.usedBeforeEdit.action}
        </Button>
      )}
      {editing && (
        <EditUsedBeforeDialog
          subscriptionId={editing}
          onClose={() => setEditing(null)}
          onSaved={saved}
        />
      )}
      {toast && <Toast message={toast} onDismiss={() => setToast(null)} />}
    </>
  );
}
