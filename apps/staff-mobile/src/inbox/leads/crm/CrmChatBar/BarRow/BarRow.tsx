import { View } from 'react-native';
import { AppText, Button, IconButton, space, StatusChip, t, type, useTheme } from '@ab/mobile-kit';
import { ContactIcon, MoreIcon } from '@/inbox/shared/chat-icons';
import type { BarRowProps } from './BarRow.types';

/**
 * One row, never wrapped, so the messages keep the screen: status, owner, the primary write,
 * then the contact and the rest of the writes behind icons. At 360 dp and a large font only the
 * status chip and the owner give way; on an unassigned chat the claim button already says so,
 * and the owner text, which would get no width there, is not drawn.
 */
export function BarRow({ status, owner, primary, more, busy, onSheet }: BarRowProps) {
  const { color } = useTheme();
  const claiming = primary?.key === 'claim';
  return (
    <View
      testID="crm-chat-row"
      style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}
    >
      <View testID="crm-status" style={{ flexShrink: 1 }}>
        <StatusChip {...status} size="sm" />
      </View>
      {claiming ? null : (
        <AppText
          testID="crm-owner"
          numberOfLines={1}
          style={{ flex: 1, fontSize: type.size.sm, color: color.ink2 }}
        >
          {owner ?? ''}
        </AppText>
      )}
      {primary === null ? null : (
        <View testID="crm-primary" style={{ flexShrink: 0, marginStart: 'auto' }}>
          <Button label={primary.label} onPress={primary.run} busy={busy} />
        </View>
      )}
      <IconButton
        label={t.crm.inbox.screen.contactTitle}
        onPress={() => onSheet('contact')}
        compact
      >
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
