import { cancelOffered } from '@ab/money';
import { routePath } from '@ab/core';
import { subscriptionRoutes } from '@ab/shared';
import { pushInTab } from '@/core/nav/back-within';
import { View } from 'react-native';
import { pathKey, t, Button, call } from '@ab/mobile-kit';
import { CancelPackage } from '@/payments';
import type { SubscriptionActionsProps } from './SubscriptionActions.types';

/** docs/07 §6: full width, never shrink-wrapped in the tag line. */
export function SubscriptionActions({ sub, pay }: SubscriptionActionsProps) {
  const cancel = cancelOffered(sub);
  if (!pay && !cancel) return null;
  return (
    <View testID="subscription-actions" style={{ width: '100%', gap: 8 }}>
      {pay ? (
        <Button
          variant="secondary"
          label={t.mobileMoney.recordPayment}
          accessibilityLabel={`${t.mobileMoney.recordPayment} · ${sub.student.name}`}
          onPress={() => pushInTab(`/students/payment/${sub.student.id}`)}
        />
      ) : null}
      {cancel ? (
        <CancelPackage
          subscriptionId={sub.id}
          cancel={(body) =>
            call({
              method: 'POST',
              path: routePath(subscriptionRoutes.cancel, { id: sub.id }),
              body,
            })
          }
          stale={[pathKey('/subscriptions'), ['students', sub.student.id]]}
        />
      ) : null}
    </View>
  );
}
