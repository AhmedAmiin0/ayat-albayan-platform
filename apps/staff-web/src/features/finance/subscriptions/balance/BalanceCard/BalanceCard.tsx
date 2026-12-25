import { cancelOffered, owesMore, subscriptionStatusStyle } from '@ab/money';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Button, FormAlert, StatusChip, Toast, t } from '@ab/web-kit';
import { RecordPaymentDialog } from '@/features/finance/payments/record/RecordPaymentDialog';
import {
  cancelSubscription,
  studentBalanceQuery,
  type SubscriptionView,
} from '@/features/finance/subscriptions/api';
import { CancelPackageDialog } from '@/features/finance/subscriptions/cancel/CancelPackageDialog';
import { BalanceDetails } from '@/features/finance/subscriptions/balance/BalanceDetails';
import { EditUsedBeforeAction } from '@/features/finance/subscriptions/used-before/EditUsedBeforeAction';
import { EditStartDateAction } from '@/features/finance/subscriptions/start-date/EditStartDateAction';
import { CreateSubscriptionDialog } from '@/features/finance/subscriptions/create/CreateSubscriptionDialog';
import { packageName, unpaidFlagged } from '@/features/finance/subscriptions/format';
import type { StudentLabel as PickedStudent } from '@ab/shared';

/** Packages on the profile (R-SUB-01/02/03); cancel only when made by mistake with nothing paid. */
export function BalanceCard({ student }: { student: PickedStudent }) {
  const balance = useQuery(studentBalanceQuery(student.id));
  const [creating, setCreating] = useState(false);
  // The package itself, not «the current one»: the balance is read again under an open dialog, and
  // the second press after a lost answer must not pay or cancel the one that is current by then.
  const [paying, setPaying] = useState<SubscriptionView | null>(null);
  const [cancelling, setCancelling] = useState<SubscriptionView | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const saved = (message: string) => () => {
    setCreating(false);
    setPaying(null);
    setCancelling(null);
    setToast(message);
  };
  const view = balance.data;
  const current = view?.current ?? null;
  const owed = current && owesMore(current) ? current : null;
  const isOld = balance.isError || balance.isPaused;
  const whyOld = balance.isPaused ? t.mobileFinance.offline : t.common.error;

  return (
    <>
      {isOld && <FormAlert className="mb-6">{whyOld}</FormAlert>}
      {/* Hidden, not taken away: no button may act on an old balance, but a dialog opened from one
          of them (drawn on the body) keeps its entry. */}
      <section
        hidden={isOld}
        aria-labelledby="balance-title"
        className="mb-6 grid gap-2 border-b border-rule pb-5"
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h2 id="balance-title" className="font-display text-h3 font-bold">
            {t.subscriptions.balance}
          </h2>
          {current && (
            <StatusChip
              size="sm"
              {...subscriptionStatusStyle[current.status]}
              label={t.enums.subscriptionStatus[current.status]}
            />
          )}
          {view && unpaidFlagged(current, view.remaining) && (
            <StatusChip size="sm" tone="act" glyph="struck" label={t.subscriptions.unpaidFlag} />
          )}
          <div className="ms-auto flex gap-2">
            {owed && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={balance.isFetching}
                onClick={() => setPaying(owed)}
              >
                {t.payments.record}
              </Button>
            )}
            {current && <EditUsedBeforeAction pkg={current} />}
            {current && <EditStartDateAction pkg={current} />}
            {current && cancelOffered(current) && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setCancelling(current)}
              >
                {t.subscriptions.cancel.action}
              </Button>
            )}
            <Button type="button" variant="secondary" size="sm" onClick={() => setCreating(true)}>
              {t.subscriptions.new}
            </Button>
          </div>
        </div>
        {view && !current && <p className="text-sm text-ink-3">{t.subscriptions.empty}</p>}
        {view && current && <BalanceDetails view={view} current={current} />}
        {paying && (
          <RecordPaymentDialog
            subscription={paying}
            onClose={() => setPaying(null)}
            onSaved={saved(t.payments.saved)}
          />
        )}
        {cancelling && (
          <CancelPackageDialog
            subscriptionId={cancelling.id}
            label={`${packageName(cancelling)} · ${student.name}`}
            cancel={(body) => cancelSubscription(cancelling.id, body)}
            onClose={() => setCancelling(null)}
            onDone={(message) => saved(message)()}
          />
        )}
        {creating && (
          <CreateSubscriptionDialog
            student={student}
            onClose={() => setCreating(false)}
            onSaved={saved(t.subscriptions.saved)}
          />
        )}
      </section>
      {toast && <Toast message={toast} onDismiss={() => setToast(null)} />}
    </>
  );
}
