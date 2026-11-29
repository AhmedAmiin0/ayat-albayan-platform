import { View } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { MenuSheet } from '../../../ui/feedback/MenuSheet';
import { ChannelMenuSteps } from '../ChannelMenuSteps';
import type { ChannelMessageMenuProps } from './ChannelMessageMenu.types';

/** Edit is the sender's for 15 minutes; delete the sender's for 48 hours, or the admin's any. */
export function ChannelMessageMenu({ refs, held, ...exits }: ChannelMessageMenuProps) {
  return (
    <MenuSheet
      open={held !== null}
      label={t.studentChannel.actions.menu}
      testID="channel-message-menu"
      onClose={exits.onClose}
    >
      <View style={{ gap: 8 }}>
        {held ? (
          <ChannelMenuSteps refs={refs} message={held.message} offers={held.offers} {...exits} />
        ) : null}
      </View>
    </MenuSheet>
  );
}
