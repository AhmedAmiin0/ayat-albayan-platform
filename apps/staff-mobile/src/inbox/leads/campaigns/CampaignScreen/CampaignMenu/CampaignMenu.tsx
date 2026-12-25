import { IconButton, InsetGroup, ListRow, MenuSheet, Notice, t, useTheme } from '@ab/mobile-kit';
import { MoreIcon } from '@/inbox/shared/chat-icons';
import type { CampaignMenuProps } from './CampaignMenu.types';
import { useCampaignMenu } from './use-campaign-menu';

/** «⋯»: pause, resume or cancel, as the state allows; nothing when none is allowed. */
export function CampaignMenu(props: CampaignMenuProps) {
  const { color } = useTheme();
  const menu = useCampaignMenu(props);
  if (!menu.any) return null;
  return (
    <>
      <IconButton label={t.common.more} onPress={menu.show} testID="campaign-menu">
        <MoreIcon color={color.lapis} />
      </IconButton>
      <MenuSheet
        open={menu.open}
        onClose={menu.close}
        testID="campaign-menu-sheet"
        label={t.common.more}
      >
        {menu.warning && <Notice message={menu.warning} />}
        <InsetGroup>
          {menu.rows.map((row) => (
            <ListRow key={row.key} title={row.title} onPress={row.press} />
          ))}
        </InsetGroup>
      </MenuSheet>
    </>
  );
}
