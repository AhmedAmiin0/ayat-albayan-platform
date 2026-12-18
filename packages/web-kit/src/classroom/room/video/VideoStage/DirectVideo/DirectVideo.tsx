import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { DirectVideoProps } from './DirectVideo.types';
import { useDirectVideo } from './use-direct-video';

/** A direct https video; never cropped. */
export function DirectVideo(props: DirectVideoProps) {
  const { ref } = useDirectVideo(props);
  return (
    <video
      ref={ref}
      src={props.url}
      aria-label={t.classroom.video.stage}
      controls={props.controls}
      playsInline
      preload="metadata"
      onError={props.onFailed}
      className="size-full object-contain"
    >
      {/* A pasted link brings no captions; the empty track keeps the element ready for one. */}
      <track kind="captions" />
    </video>
  );
}
