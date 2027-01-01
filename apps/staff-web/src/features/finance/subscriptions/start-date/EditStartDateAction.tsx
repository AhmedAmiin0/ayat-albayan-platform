import type { SubscriptionStatus } from '@ab/catalog';
import { useState } from 'react';
import { Button, Toast, t } from '@ab/web-kit';
import { usePermissions } from '@/features/people/auth';
import {
  EditStartDateDialog,
  type StartDatePackage,
} from '@/features/finance/subscriptions/start-date/EditStartDateDialog';

export interface EditStartDateActionProps {
  pkg: StartDatePackage & { status: SubscriptionStatus | null };
}

/** Only with subscriptions.edit_terms (not set_start_date alone), never on a cancelled package. */
export function EditStartDateAction({ pkg }: EditStartDateActionProps) {
  const allowed = usePermissions().can('subscriptions.edit_terms');
  // The package the dialog was opened for: `pkg` may be another one after a new balance read.
  const [editing, setEditing] = useState<StartDatePackage | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const saved = () => {
    setEditing(null);
    setToast(t.salesMoney.startDateEdit.saved);
  };
  const offered = allowed && pkg.status !== 'cancelled';
  return (
    <>
      {offered && (
        <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(pkg)}>
          {t.salesMoney.startDateEdit.action}
        </Button>
      )}
      {editing && (
        <EditStartDateDialog pkg={editing} onClose={() => setEditing(null)} onSaved={saved} />
      )}
      {toast && <Toast message={toast} onDismiss={() => setToast(null)} />}
    </>
  );
}
