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
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const saved = () => {
    setOpen(false);
    setToast(t.salesMoney.usedBeforeEdit.saved);
  };
  const offered = usedBeforeEditOffered({
    cancelled: pkg.status === 'cancelled',
    pastStart: pkg.starts_on < riyadhToday(),
    current: pkg.lessons_used_before ?? 0,
  });
  if (!allowed || !offered) return null;
  return (
    <>
      <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(true)}>
        {t.salesMoney.usedBeforeEdit.action}
      </Button>
      {open && (
        <EditUsedBeforeDialog
          subscriptionId={pkg.id}
          onClose={() => setOpen(false)}
          onSaved={saved}
        />
      )}
      {toast && <Toast message={toast} onDismiss={() => setToast(null)} />}
    </>
  );
}
