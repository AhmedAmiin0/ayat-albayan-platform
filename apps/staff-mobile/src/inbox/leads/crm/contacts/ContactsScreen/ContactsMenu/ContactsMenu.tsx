import { IconButton, InsetGroup, ListRow, MenuSheet, t, useTheme } from '@ab/mobile-kit';
import { MoreIcon } from '@/inbox/shared/chat-icons';
import type { ContactsMenuProps } from './ContactsMenu.types';
import { useContactsMenu } from './use-contacts-menu';

/** «⋯»: a new contact, the import, tags, fields and multi-select. */
export function ContactsMenu(props: ContactsMenuProps) {
  const { color } = useTheme();
  const menu = useContactsMenu(props);
  return (
    <>
      <IconButton label={t.common.more} onPress={menu.show} testID="contacts-menu">
        <MoreIcon color={color.lapis} />
      </IconButton>
      <MenuSheet
        open={menu.open}
        onClose={menu.close}
        testID="contacts-menu-sheet"
        label={t.common.more}
      >
        <InsetGroup>
          {menu.rows.map((row) => (
            <ListRow key={row.key} title={row.title} onPress={row.press} />
          ))}
        </InsetGroup>
      </MenuSheet>
    </>
  );
}
