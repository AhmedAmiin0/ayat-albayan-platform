import { View } from 'react-native';
import { t } from '@ab/mobile-kit';
import { PillButton } from '@/core/ui/primitives/PillButton';
import { ThreadMenu } from '@/inbox/thread/components/ThreadMenu';
import type { SubscribePillProps } from './SubscribePill.types';
import { useSubscribePill } from './use-subscribe-pill';

export function SubscribePill(props: SubscribePillProps) {
  const p = useSubscribePill(props);
  return (
    <View testID="subscribe-action" style={{ flexShrink: 0 }}>
      <PillButton
        label={props.action.label}
        accessibilityLabel={props.action.accessibilityLabel}
        onPress={p.press}
      />
      {p.items ? (
        <ThreadMenu
          open={p.picking}
          label={t.inbox.subscription.pickStudent}
          items={p.items}
          onClose={p.close}
        />
      ) : null}
    </View>
  );
}
