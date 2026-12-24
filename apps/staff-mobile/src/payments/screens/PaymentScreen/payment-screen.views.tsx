import type { ReactNode } from 'react';
import { EmptyState, ErrorState, KeyboardScroll, t } from '@ab/mobile-kit';
import { PaymentForm } from '@/payments/components/PaymentForm';
import type { PaymentPhase, PaymentScreenView } from './PaymentScreen.types';

export const PHASE_VIEWS: Record<PaymentPhase, (view: PaymentScreenView) => ReactNode> = {
  form: ({ studentId, balance, offline, retry, back }) => (
    <KeyboardScroll
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingBottom: 32 }}
      keyboardDismissMode="on-drag"
    >
      {balance ? (
        <PaymentForm
          studentId={studentId}
          balance={balance}
          offline={offline}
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
