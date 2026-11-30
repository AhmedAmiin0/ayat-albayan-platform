import { packageCancelOffered } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Button, t } from '@ab/web-kit';
import { CancelPackageDialog, packageCancelCheckQuery } from '@/features/finance/subscriptions';
import { cancelAnyPackage, useRefreshAfterPackageCancel } from './package-cancel-api';

interface SalesPackageCancelProps {
  studentId: string;
  subscriptionId: string;
  label: string;
  onDone: (message: string) => void;
}

/** Needs subscriptions.stop; shown only when the server's check (no lessons or payments) allows. */
export function SalesPackageCancel(props: SalesPackageCancelProps) {
  const { studentId, subscriptionId, label, onDone } = props;
  // The server gates it (subscriptions.stop): a 403 without the key hides the button too.
  const check = useQuery(packageCancelCheckQuery(subscriptionId));
  const [open, setOpen] = useState(false);
  const refresh = useRefreshAfterPackageCancel(studentId);
  if (!packageCancelOffered(check.data)) return null;
  return (
    <>
      <Button type="button" variant="danger-quiet" onClick={() => setOpen(true)}>
        {t.subscriptions.cancel.action}
      </Button>
      {open && (
        <CancelPackageDialog
          subscriptionId={subscriptionId}
          label={label}
          cancel={(body) => cancelAnyPackage(subscriptionId, body)}
          staleKey={['sales']}
          onClose={() => setOpen(false)}
          onDone={(message) => {
            setOpen(false);
            void refresh();
            onDone(message);
          }}
        />
      )}
    </>
  );
}
