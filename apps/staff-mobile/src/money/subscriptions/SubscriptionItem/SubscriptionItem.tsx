import { subscriptionStatusStyle, type SubscriptionView } from '@ab/money';
import { View } from 'react-native';
import { t, type, useTheme, AppText, ListRow, StatusChip, money } from '@ab/mobile-kit';
import { packageName, paidLine } from '@/core/lib/money/format';
import { SubscriptionActions } from './SubscriptionActions';
import type { SubscriptionItemProps } from './SubscriptionItem.types';
import { useSubscriptionItem } from './use-subscription-item';

/**
 * The status word; a status newer than this bundle (an old OTA) shows its code instead of nothing.
 */
const statusLabels = new Map<string, string>(Object.entries(t.enums.subscriptionStatus));
const statusLabel = (status: SubscriptionView['status']): string =>
  statusLabels.get(status) ?? status;

export function SubscriptionItem({ sub, threshold }: SubscriptionItemProps) {
  const { color } = useTheme();
  const { due, partial, pay, remaining, open } = useSubscriptionItem({ sub, threshold });
  return (
    <ListRow
      title={sub.student.name}
      meta={sub.student.code}
      subtitle={`${packageName(sub)} · ${money(sub.price, sub.currency)}`}
      onPress={open}
      tags={
        <>
          <AppText
            style={{
              fontFamily: due ? type.ui[700] : type.ui[500],
              fontSize: type.size.xs,
              color: due ? color.act : color.ink2,
            }}
          >
            {remaining}
          </AppText>
          {partial ? (
            <AppText style={{ fontSize: type.size.xs, color: color.ink2 }}>{paidLine(sub)}</AppText>
          ) : null}
          <SubscriptionActions sub={sub} pay={pay} />
        </>
      }
      trailing={
        <View>
          <StatusChip
            {...subscriptionStatusStyle[sub.status]}
            label={statusLabel(sub.status)}
            size="sm"
          />
        </View>
      }
    />
  );
}
