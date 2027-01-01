import { counted } from '@ab/core';
import { packageCancelOffered } from '@ab/client-core';
import { useState } from 'react';
import { useHolds, t } from '@ab/mobile-kit';
import { Note } from '@/more';
import { CancelPackage } from '@/payments';
import { cancelAnyPackage, packageCancelStale, usePackageCancelCheck } from './student-api';

interface PackageCancelActionProps {
  studentId: string;
  /** The current package (`current_id`); null: none. */
  subscriptionId: string | null;
}

const doneText = (lessons: number): string =>
  lessons > 0
    ? counted(t.subscriptions.cancel.doneLessons, lessons)
    : t.subscriptions.cancel.done;

/** Shown only when the server's cancel check (no lessons, no payments) passes. */
export function PackageCancelAction({ studentId, subscriptionId }: PackageCancelActionProps) {
  const allowed = useHolds('subscriptions.stop');
  const check = usePackageCancelCheck({ subscriptionId, enabled: allowed });
  const [done, setDone] = useState<number | null>(null);
  if (done !== null) return <Note>{doneText(done)}</Note>;
  if (!allowed || subscriptionId === null || !packageCancelOffered(check.data)) return null;
  return (
    <CancelPackage
      subscriptionId={subscriptionId}
      cancel={(body) => cancelAnyPackage(subscriptionId, body)}
      stale={packageCancelStale(studentId)}
      onDone={setDone}
    />
  );
}
