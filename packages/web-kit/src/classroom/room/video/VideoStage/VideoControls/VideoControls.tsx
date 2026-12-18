import { t } from '@ab/web-kit/lib/i18n/i18n';
import { RoomButton } from '@ab/web-kit/classroom/room/components/RoomButton';
import type { VideoControlsProps } from './VideoControls.types';

/** The controller's row under the video: play or pause for everyone, and stop it for everyone. */
export function VideoControls({ playing, onToggle, onStop }: VideoControlsProps) {
  return (
    <div
      role="group"
      aria-label={t.classroom.video.stage}
      className="flex flex-wrap items-center gap-2"
    >
      <RoomButton
        icon={playing ? 'pause' : 'play'}
        label={playing ? t.classroom.video.pause : t.classroom.video.play}
        data-testid="video-toggle"
        onClick={onToggle}
      />
      <RoomButton
        icon="stop"
        variant="danger-quiet"
        label={t.classroom.video.stop}
        title={t.classroom.video.stopHint}
        data-testid="video-stop"
        onClick={onStop}
      />
    </div>
  );
}
