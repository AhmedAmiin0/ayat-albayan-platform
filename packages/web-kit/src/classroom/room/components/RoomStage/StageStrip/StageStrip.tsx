import { t } from '@ab/web-kit/lib/i18n/i18n';
import { cn } from '@ab/web-kit/lib/utils';
import { RoomButton } from '@ab/web-kit/classroom/room/components/RoomButton';
import { VideoTile } from '@ab/web-kit/classroom/room/components/VideoTile';
import type { StageStripProps } from './StageStrip.types';
import { useStageStrip } from './use-stage-strip';


/** The cameras beside the stage; the strip can be hidden. */
export function StageStrip({ strip, attach, actionFor, enlarge, wideStrip }: StageStripProps) {
  const shown = useStageStrip();
  if (strip.length === 0) return null;
  return (
    <div className="flex shrink-0 items-start gap-2 lg:flex-col">
      <RoomButton
        icon="people"
        on={shown.open}
        aria-expanded={shown.open}
        label={shown.open ? t.classroom.stage.hideStrip : t.classroom.stage.showStrip}
        onClick={shown.toggle}
        className="shrink-0"
      />
      <ul
        aria-label={t.classroom.people}
        hidden={!shown.open}
        className={cn(
          'flex min-w-0 gap-2 overflow-x-auto pb-1 lg:w-48 lg:flex-col lg:overflow-x-visible lg:overflow-y-auto lg:pb-0',
          !shown.open && 'hidden',
        )}
      >
        {strip.map((tile) => (
          <VideoTile
            key={tile.key}
            tile={tile}
            attach={attach}
            action={actionFor(tile)}
            enlarge={enlarge}
            className={cn(
              'aspect-video min-h-0 shrink-0 lg:w-full',
              wideStrip ? 'w-40' : 'w-32 sm:w-40',
            )}
          />
        ))}
      </ul>
    </div>
  );
}
