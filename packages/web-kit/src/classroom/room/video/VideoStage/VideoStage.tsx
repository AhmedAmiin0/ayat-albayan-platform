import { Button } from '@ab/web-kit/components/ui/form/Button';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { DirectVideo } from './DirectVideo';
import { VideoControls } from './VideoControls';
import type { VideoStageProps } from './VideoStage.types';
import { useVideoStage } from './use-video-stage';
import { YouTubeFrame } from './YouTubeFrame';

const V = t.classroom.video;

/**
 * The shared video on the stage (docs/78 Part 2): the same second for everyone; the cameras go to
 * the strip. Whoever may control it gets play, pause and stop under it.
 */
export function VideoStage(props: VideoStageProps) {
  const { view, follow, onPlayer, toggle, stop } = useVideoStage(props);
  const { source } = view;
  if (!source) return null;
  return (
    <section aria-label={V.stage} className="flex size-full min-h-60 flex-col gap-2">
      <div className="relative grid min-h-0 flex-1 place-items-center overflow-hidden rounded-md bg-inverse">
        {source.k === 'yt' ? (
          <YouTubeFrame id={source.id} events={follow.events} onPlayer={onPlayer} />
        ) : (
          <DirectVideo
            url={source.u}
            controls={view.canControl}
            events={follow.events}
            onPlayer={onPlayer}
          />
        )}
        {follow.blocked && (
          <Button type="button" className="absolute" onClick={follow.tap}>
            {V.tapToPlay}
          </Button>
        )}
      </div>
      {view.canControl && <VideoControls playing={view.playing} onToggle={toggle} onStop={stop} />}
    </section>
  );
}
