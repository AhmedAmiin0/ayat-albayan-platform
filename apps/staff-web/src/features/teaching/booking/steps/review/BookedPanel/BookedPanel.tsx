import { t } from '@ab/web-kit';
import { RecordPaymentDialog } from '@/features/finance/payments';
import { CreateSubscriptionDialog } from '@/features/finance/subscriptions';
import { BookedActions } from './BookedActions';
import type { BookedPanelProps } from './BookedPanel.types';
import { BookedSummary } from './BookedSummary';
import { useBookedPanel } from './use-booked-panel';

/**
 * After POST /booking: what was created, the queued WhatsApp confirmation, the subscription for a
 * regular package, and the way to the week (or back to the chat).
 */
export function BookedPanel(props: BookedPanelProps) {
  const s = useBookedPanel(props);
  return (
    <section aria-labelledby="booked-title" className="grid justify-items-start gap-3 py-2">
      <BookedSummary
        kind={props.kind}
        subscribed={s.subscribed}
        firstAt={s.firstAt}
        tz={props.tz}
        lessonCount={props.result.lessons.length}
        confirmationQueued={props.result.message_ids.length > 0}
      />
      <BookedActions state={s} teacherId={props.teacherId} chatPhone={props.chatPhone} />
      {s.payFor && (
        <RecordPaymentDialog
          invoiceId={s.payFor.invoiceId}
          student={s.payFor.student}
          onClose={s.closePay}
          onSaved={s.onPaid}
        />
      )}
      {s.paid && <p className="font-semibold text-ok">{t.payments.saved}</p>}
      {s.subscribeDialogFor && (
        <CreateSubscriptionDialog
          student={s.subscribeDialogFor}
          onClose={s.closeSubscribe}
          onSaved={s.onSubscribed}
        />
      )}
    </section>
  );
}
