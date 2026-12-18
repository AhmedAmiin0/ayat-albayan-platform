import { View } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { Button } from '../../../ui';
import { space } from '../../../theme';
import { LinkIcon } from '../../live/room-icons';
import type { VideoShareButtonProps } from './VideoShareButton.types';
import { useVideoShareButton } from './use-video-share-button';
import { VideoLinkSheet } from './VideoLinkSheet';

/**
 * «Video by link» in its own row over the round controls, like the mushaf's: a leader, or a
 * student the teacher allowed, while the switch is on.
 */
export function VideoShareButton(props: VideoShareButtonProps) {
  const share = useVideoShareButton(props);
  if (!share.shown) return null;
  return (
    <View style={{ paddingHorizontal: space[3], paddingTop: space[2] }}>
      <Button
        label={share.on ? t.classroom.video.change : t.classroom.video.share}
        variant={share.on ? 'primary' : 'secondary'}
        onPress={share.ask}
        icon={(ink) => <LinkIcon color={ink} />}
      />
      <VideoLinkSheet open={share.asking} onPlay={share.open} onClose={share.close} />
    </View>
  );
}
