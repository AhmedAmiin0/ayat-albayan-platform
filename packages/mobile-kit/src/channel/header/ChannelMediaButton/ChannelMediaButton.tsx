import { GalleryIcon } from '../../../chat-ui/icons/composer-icons';
import { t } from '../../../lib/i18n/i18n';
import { IconButton } from '../../../ui/primitives/IconButton';
import { ChannelMediaSheet } from '../../media/tabs/ChannelMediaSheet';
import type { ChannelMediaButtonProps } from './ChannelMediaButton.types';
import { useChannelMediaButton } from './use-channel-media-button';

/** The chat header's way into its saved media (the teacher's and the family's chats only). */
export function ChannelMediaButton(p: ChannelMediaButtonProps) {
  const { shown, open, ink, show, hide } = useChannelMediaButton(p);
  if (!shown) return null;
  return (
    <>
      <IconButton label={t.studentChannel.mediaTabs.open} onPress={show} testID="channel-media">
        <GalleryIcon color={ink} />
      </IconButton>
      <ChannelMediaSheet open={open} refs={p.refs} onClose={hide} />
    </>
  );
}
