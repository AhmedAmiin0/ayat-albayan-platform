import { router, useLocalSearchParams } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { z } from 'zod';
import { t, BackButton, FilterPills, Screen, ScreenHeader } from '@ab/mobile-kit';
import { MyEarningsView } from '@/sales-money/screens/MyEarningsView';
import { MyPaymentsView } from '@/sales-money/screens/MyPaymentsView';
import { MyWalletView } from '@/sales-money/wallet/MyWalletView';

const moneyView = z.enum(['wallet', 'statements', 'payments']);
export type MoneyView = z.infer<typeof moneyView>;

const VIEW_SCREEN: Record<MoneyView, () => ReactNode> = {
  wallet: MyWalletView,
  statements: MyEarningsView,
  payments: MyPaymentsView,
};

const VIEWS = (): { value: MoneyView; label: string }[] => [
  { value: 'wallet', label: t.assistantPortal.wallet.views.commissions },
  { value: 'statements', label: t.assistantPortal.wallet.views.statements },
  { value: 'payments', label: t.assistantPortal.nav.payments },
];

/** Read-only. */
export function MyMoneyScreen() {
  // The sales transfer's success screen links here with ?view=payments.
  const params = useLocalSearchParams<{ view?: string }>();
  const [view, setView] = useState<MoneyView>(moneyView.catch('wallet').parse(params.view));
  const Shown = VIEW_SCREEN[view];
  return (
    <Screen>
      <ScreenHeader
        title={t.assistantPortal.nav.earnings}
        leading={<BackButton onPress={() => router.back()} />}
      />
      <FilterPills
        items={VIEWS()}
        value={view}
        onChange={setView}
        accessibilityLabel={t.sales.views.money}
      />
      <Shown />
    </Screen>
  );
}
