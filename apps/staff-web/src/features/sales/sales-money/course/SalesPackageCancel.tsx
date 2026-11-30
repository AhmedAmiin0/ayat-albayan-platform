import { packageCancelOffered } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Button, t } from '@ab/web-kit';
import { usePermissions } from '@/features/people/auth';
import { CancelPackageDialog, packageCancelCheckQuery } from '@/features/finance/subscriptions';
import { cancelAnyPackage, useRefreshAfterPackageCancel } from './package-cancel-api';

interface SalesPackageCancelProps {
  studentId: string;
  subscriptionId: string;
  label: string;
  onDone: (message: string) => void;
}

/** Needs subscriptions.stop (the POST's key); shown only when the server's check allows. */
export function SalesPackageCancel(props: SalesPackageCancelProps) {
  const { studentId, subscriptionId, label, onDone } = props;
  const { can } = usePermissions();
  const stops = can('subscriptions.stop');
  const check = useQuery({ ...packageCancelCheckQuery(subscriptionId), enabled: stops });
  const [open, setOpen] = useState(false);
  const refresh = useRefreshAfterPackageCancel(studentId);
  if (!stops || !packageCancelOffered(check.data)) return null;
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
