import { Button } from '@ab/web-kit/components/ui/form/Button';
import { FormAlert } from '@ab/web-kit/components/ui/form/FormAlert';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { DirectVideo } from './DirectVideo';
import { VideoControls } from './VideoControls';
import type { VideoStageProps } from './VideoStage.types';
import { useVideoStage } from './use-video-stage';
import { YouTubeFrame } from './YouTubeFrame';

/**
 * The shared video on the stage (docs/78 Part 2): the same second for everyone; the cameras go to
 * the strip. Whoever may control it gets play, pause and stop under it.
 */
export function VideoStage(props: VideoStageProps) {
  const { view, source, follow, onPlayer, toggle, stop, failed, onFailed } = useVideoStage(props);
  if (!source) return null;
  return (
    <section
      aria-label={t.classroom.video.stage}
      className="flex size-full min-h-60 flex-col gap-2"
    >
      <div className="relative grid min-h-0 flex-1 place-items-center overflow-hidden rounded-md bg-inverse">
        {source.k === 'yt' ? (
          <YouTubeFrame id={source.id} events={follow.events} {...{ onPlayer, onFailed }} />
        ) : (
          <DirectVideo
            url={source.u}
            controls={view.canControl}
            events={follow.events}
            onPlayer={onPlayer}
            onFailed={onFailed}
          />
        )}
        {follow.blocked && (
          <Button type="button" className="absolute" onClick={follow.tap}>
            {t.classroom.video.tapToPlay}
          </Button>
        )}
      </div>
      {failed && <FormAlert>{t.classroom.video.failed}</FormAlert>}
      {view.canControl && <VideoControls playing={view.playing} onToggle={toggle} onStop={stop} />}
    </section>
  );
}
