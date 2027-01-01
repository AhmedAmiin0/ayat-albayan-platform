import type { ReactNode } from 'react';
import { EmptyState, ErrorState, KeyboardScroll, space, t } from '@ab/mobile-kit';
import { PaymentForm } from '@/payments/components/PaymentForm';
import type { PaymentPhase, StudentPaymentView } from './StudentPayment.types';

export const PHASE_VIEWS: Record<PaymentPhase, (view: StudentPaymentView) => ReactNode> = {
  form: ({ studentId, sub, packages, hold, before, read, retry, back }) => (
    <KeyboardScroll
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingBottom: space[6] }}
      keyboardDismissMode="on-drag"
    >
      {sub ? (
        <PaymentForm
          studentId={studentId}
          sub={sub}
          packages={packages}
          onHold={hold}
          before={before}
          read={read}
          onRetry={retry}
          onDone={back}
        />
      ) : null}
    </KeyboardScroll>
  ),
  forbidden: () => <EmptyState title={t.common.forbidden} />,
  empty: () => <EmptyState title={t.subscriptions.empty} />,
  error: ({ retry, reason }) => <ErrorState onRetry={retry} message={reason} />,
  loading: () => null,
};
