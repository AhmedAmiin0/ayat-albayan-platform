import { youtubeEmbedUrl } from '@ab/shared/video';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { YouTubeFrameProps } from './YouTubeFrame.types';
import { useYouTubeFrame } from './use-you-tube-frame';

/** The privacy-enhanced YouTube embed, driven through the IFrame Player API. */
export function YouTubeFrame(props: YouTubeFrameProps) {
  const { frame } = useYouTubeFrame(props);
  return (
    <iframe
      ref={frame}
      src={youtubeEmbedUrl(props.id)}
      title={t.classroom.video.stage}
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
      referrerPolicy="strict-origin-when-cross-origin"
      className="size-full border-0"
    />
  );
}
