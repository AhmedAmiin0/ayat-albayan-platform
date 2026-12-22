import { View } from 'react-native';
import { AppText, Button, IconButton, space, StatusChip, t, type, useTheme } from '@ab/mobile-kit';
import { ContactIcon, MoreIcon } from '@/inbox/shared/chat-icons';
import type { BarRowProps } from './BarRow.types';

/**
 * One row, never wrapped, so the messages keep the screen: status, owner, the primary write,
 * then the contact and the rest of the writes behind icons.
 */
export function BarRow({ status, owner, primary, more, onSheet }: BarRowProps) {
  const { color } = useTheme();
  return (
    <View
      testID="crm-chat-row"
      style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}
    >
      <StatusChip {...status} size="sm" />
      <AppText
        testID="crm-owner"
        numberOfLines={1}
        style={{ flex: 1, fontSize: type.size.sm, color: color.ink2 }}
      >
        {owner ?? ''}
      </AppText>
      {primary === null ? null : <Button label={primary.label} onPress={primary.run} />}
      <IconButton label={t.crm.inbox.screen.contactTitle} onPress={() => onSheet('contact')} compact>
        <ContactIcon color={color.lapis} />
      </IconButton>
      {more ? (
        <IconButton
          label={t.crm.inbox.actions.more}
          onPress={() => onSheet('actions')}
          testID="crm-more"
          compact
        >
          <MoreIcon color={color.lapis} />
        </IconButton>
      ) : null}
    </View>
  );
}
