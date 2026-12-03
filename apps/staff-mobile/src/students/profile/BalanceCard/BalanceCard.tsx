import { subscriptionStatusStyle } from '@ab/money';
import { View } from 'react-native';
import { t, shape, useTheme, AppText, StatusChip } from '@ab/mobile-kit';
import { RecentPayments } from '@/payments';
import { SectionLabel } from '@/core/ui/surface/SectionLabel';
import { BalanceDetails } from './BalanceDetails';
import { useBalanceCard } from './use-balance-card';

/** Balance (R-SUB-01/03, R-MOB-02): saffron only when renewal is due; nothing while unknown. */
export function BalanceCard({ studentId }: { studentId: string }) {
  const { color } = useTheme();
  const { balance, line, current, small } = useBalanceCard(studentId);
  if (!balance) return null;
  return (
    <View style={{ gap: 20 }}>
      <View
        style={{
          gap: 6,
          padding: 12,
          borderRadius: shape.radius.lg,
          borderWidth: 1,
          borderColor: color.rule,
          backgroundColor: color.raised,
        }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
          <SectionLabel>{t.subscriptions.balance}</SectionLabel>
          {current ? (
            <StatusChip
              {...subscriptionStatusStyle[current.status]}
              label={t.enums.subscriptionStatus[current.status]}
              size="sm"
            />
          ) : null}
        </View>
        {line && current ? (
          <BalanceDetails studentId={studentId} current={current} line={line} small={small} />
        ) : (
          <AppText style={small}>{t.subscriptions.empty}</AppText>
        )}
      </View>
      {current ? <RecentPayments studentId={studentId} /> : null}
    </View>
  );
}
