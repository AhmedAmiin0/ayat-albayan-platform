import { t } from '@ab/web-kit/lib/i18n/i18n';
import { RoomButton } from '@ab/web-kit/classroom/room/components/RoomButton';
import type { VideoShareButtonProps } from './VideoShareButton.types';
import { useVideoShareButton } from './use-video-share-button';
import { VideoLinkDialog } from './VideoLinkDialog';

/** «Video by link»: a leader, or a student the teacher allowed, while the switch is on. */
export function VideoShareButton(props: VideoShareButtonProps) {
  const share = useVideoShareButton(props);
  if (!share.shown) return null;
  return (
    <>
      <RoomButton
        icon="link"
        label={share.on ? t.classroom.video.change : t.classroom.video.share}
        data-testid="video-share"
        onClick={share.ask}
      />
      {share.asking && <VideoLinkDialog onPlay={share.open} onClose={share.close} />}
    </>
  );
}
