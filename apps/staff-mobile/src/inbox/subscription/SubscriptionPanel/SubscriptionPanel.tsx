import { View } from 'react-native';
import { useTheme, StatusChip } from '@ab/mobile-kit';
import { ChildLines, FamilyList } from '@/inbox/subscription/ChildLines';
import { FamilyToggle } from './FamilyToggle';
import { SubscribePill } from './SubscribePill';
import type { SubscriptionPanelProps } from './SubscriptionPanel.types';
import { useSubscriptionPanel } from './use-subscription-panel';

/** R-SUB-01: one row to leave room for messages; nothing for a teacher's or unknown number. */
export function SubscriptionPanel(props: SubscriptionPanelProps) {
  const { color } = useTheme();
  const { panel, list, open, toggle } = useSubscriptionPanel(props);
  if (!panel) return null;
  const { action, chip, family, only } = panel;
  return (
    <View
      style={{ gap: 6, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: color.rule }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
        }}
      >
        {family ? (
          <FamilyToggle {...family} open={open} onToggle={toggle} />
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 }}>
            {chip ? <StatusChip {...chip} size="sm" /> : null}
            {only?.subscription ? <ChildLines student={only} /> : null}
          </View>
        )}
        {action ? <SubscribePill action={action} /> : null}
      </View>
      {list ? <FamilyList packaged={list.packaged} noPackage={list.noPackage} /> : null}
    </View>
  );
}
