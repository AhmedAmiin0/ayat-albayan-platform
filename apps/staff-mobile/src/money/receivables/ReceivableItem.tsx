import type { ReceivableRow } from '@ab/money';
import { pushInTab } from '@/core/nav/back-within';
import { View } from 'react-native';
import { t, type, useTheme, AppText, ListRow, money } from '@ab/mobile-kit';
import { paidOf } from '@/core/lib/money/format';
import { useCanPay } from '@/money/shared/use-can-pay';
import { daysLateText, isSevere } from './receivables';

/**
 * Student + code, guardian under it; the amount owed and how late at the inline-end. Opens the
 * payment form for who may record one.
 */
export function ReceivableItem({ row }: { row: ReceivableRow }) {
  const { color } = useTheme();
  const canPay = useCanPay();
  const late = isSevere(row.days_overdue);
  return (
    <ListRow
      title={row.student.name}
      meta={row.student.code}
      subtitle={[row.guardian?.name, paidOf(row)].filter(Boolean).join(' · ')}
      onPress={canPay ? () => pushInTab(`/students/payment/${row.student.id}`) : undefined}
      trailing={
        <View
          accessible
          accessibilityLabel={t.mobileMoney.payFor.replace('{student}', row.student.name)}
          style={{ alignItems: 'flex-end', gap: 2 }}
        >
          <AppText style={{ fontFamily: type.ui[700], fontSize: type.size.body, color: color.ink, fontVariant: ['tabular-nums'] }}>
            {money(row.owed, row.currency)}
          </AppText>
          <AppText
            style={{
              fontFamily: late ? type.ui[600] : type.ui[400],
              fontSize: type.size.xs,
              color: late ? color.act : color.ink2,
              fontVariant: ['tabular-nums'],
            }}
          >
            {daysLateText(row.days_overdue)}
          </AppText>
        </View>
      }
    />
  );
}
