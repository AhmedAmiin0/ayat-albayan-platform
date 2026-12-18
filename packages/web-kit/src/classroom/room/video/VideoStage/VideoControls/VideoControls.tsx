import { t } from '@ab/web-kit/lib/i18n/i18n';
import { RoomButton } from '@ab/web-kit/classroom/room/components/RoomButton';
import type { VideoControlsProps } from './VideoControls.types';

const V = t.classroom.video;

/** The controller's row under the video: play or pause for everyone, and stop it for everyone. */
export function VideoControls({ playing, onToggle, onStop }: VideoControlsProps) {
  return (
    <div role="group" aria-label={V.stage} className="flex flex-wrap items-center gap-2">
      <RoomButton
        icon={playing ? 'pause' : 'play'}
        label={playing ? V.pause : V.play}
        data-testid="video-toggle"
        onClick={onToggle}
      />
      <RoomButton
        icon="stop"
        variant="danger-quiet"
        label={V.stop}
        title={V.stopHint}
        data-testid="video-stop"
        onClick={onStop}
      />
    </div>
  );
}
