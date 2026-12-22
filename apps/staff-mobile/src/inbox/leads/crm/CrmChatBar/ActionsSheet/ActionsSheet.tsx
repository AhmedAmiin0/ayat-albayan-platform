import { View } from 'react-native';
import { AppText, Button, Sheet, space, t, type, useTheme } from '@ab/mobile-kit';
import type { ActionsSheetProps } from './ActionsSheet.types';

/** The chat's writes the bar has no room for: assign, snooze, close, reopen as the viewer may. */
export function ActionsSheet({ open, owner, items, onClose }: ActionsSheetProps) {
  const { color } = useTheme();
  return (
    <Sheet
      open={open}
      onClose={onClose}
      testID="crm-actions"
      label={t.crm.inbox.actions.more}
      title={t.crm.inbox.actions.more}
    >
      <View style={{ gap: space[2] }}>
        {owner === null ? null : (
          <AppText style={{ fontSize: type.size.sm, color: color.ink2 }}>{owner}</AppText>
        )}
        {items.map((item) => (
          <Button key={item.key} label={item.label} variant="secondary" onPress={item.run} />
        ))}
      </View>
    </Sheet>
  );
}
