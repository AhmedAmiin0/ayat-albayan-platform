import { Toast, t } from '@ab/web-kit';
import { RecordPaymentDialog } from '@/features/finance/payments';
import { CoursePauseDialogs } from '@/features/teaching/course-pause';
import { cancelSubscription } from '@/features/finance/subscriptions/api';
import { CancelPackageDialog } from '@/features/finance/subscriptions/cancel/CancelPackageDialog';
import { CreateSubscriptionDialog } from '@/features/finance/subscriptions/create/CreateSubscriptionDialog';
import { packageName, studentLabel } from '@/features/finance/subscriptions/format';
import type { SubscriptionDialogsProps } from './SubscriptionDialogs.types';

/** New package, payment or refund, cancel, course pause or resume, and the toast after a save. */
export function SubscriptionDialogs({ dialogs }: SubscriptionDialogsProps) {
  const { paying, cancelling, saved } = dialogs;
  return (
    <>
      {dialogs.creating && (
        <CreateSubscriptionDialog
          onClose={() => dialogs.setCreating(false)}
          onSaved={saved(t.subscriptions.saved)}
        />
      )}
      {paying && (
        <RecordPaymentDialog
          subscription={paying.sub}
          kind={paying.kind}
          onClose={() => dialogs.setPaying(null)}
          onSaved={saved(t.payments.saved)}
        />
      )}
      {cancelling && (
        <CancelPackageDialog
          subscriptionId={cancelling.id}
          label={`${packageName(cancelling)} · ${studentLabel(cancelling.student)}`}
          cancel={(body) => cancelSubscription(cancelling.id, body)}
          onClose={() => dialogs.setCancelling(null)}
          onDone={dialogs.done}
        />
      )}
      <CoursePauseDialogs
        target={dialogs.course}
        onClose={() => dialogs.setCourse(null)}
        onDone={dialogs.done}
      />
      {dialogs.toast && <Toast message={dialogs.toast} onDismiss={dialogs.dismissToast} />}
    </>
  );
}
