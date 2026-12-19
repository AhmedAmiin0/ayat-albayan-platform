import { View } from 'react-native';
import { FilterPills, IconButton, Sheet, space, SwitchRow, t, useTheme } from '@ab/mobile-kit';
import { MoreIcon } from '@/inbox/shared/chat-icons';
import { useCrmListMenu } from './use-crm-list-menu';

/** The list's own settings: preview as another role, and taking new chats or not. */
export function CrmListMenu() {
  const { color } = useTheme();
  const menu = useCrmListMenu();
  if (!menu.shown) return null;
  return (
    <>
      <IconButton label={t.common.more} onPress={menu.show} testID="crm-list-menu">
        <MoreIcon color={color.lapis} />
      </IconButton>
      <Sheet open={menu.open} onClose={menu.close} testID="crm-list-sheet" label={t.common.more}>
        <View style={{ gap: space[4], padding: space[4] }}>
          {menu.preview ? (
            <FilterPills
              items={menu.preview.views}
              value={menu.preview.value}
              onChange={menu.preview.pick}
              accessibilityLabel={t.crm.inbox.preview.label}
              role="radiogroup"
              wrap
            />
          ) : null}
          {menu.availability ? (
            <SwitchRow
              label={t.crm.inbox.actions.available}
              value={menu.availability.value}
              disabled={menu.availability.busy}
              onChange={menu.availability.change}
              testID="crm-available"
            />
          ) : null}
        </View>
      </Sheet>
    </>
  );
}
