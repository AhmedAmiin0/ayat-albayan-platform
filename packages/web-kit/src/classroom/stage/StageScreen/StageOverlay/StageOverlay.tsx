import { t } from '@ab/web-kit/lib/i18n/i18n';
import { RoomButton } from '@ab/web-kit/classroom/room/components/RoomButton';
import { VideoTile } from '@ab/web-kit/classroom/room/components/VideoTile';
import type { StageOverlayProps } from './StageOverlay.types';

/** The maximised stage's controls: the people strip toggle, the rotate hint and the strip. */
export function StageOverlay({ strip, pip, togglePip, attach, actionFor }: StageOverlayProps) {
  const stage = t.classroom.stage;
  const showStrip = pip && strip.length > 0;
  return (
    <>
      <div className="absolute inset-s-2 top-2 flex gap-2">
        <RoomButton icon="people" on={pip} label={pip ? stage.hideStrip : stage.showStrip} onClick={togglePip} />
      </div>
      <p className="absolute inset-x-0 bottom-2 hidden text-center text-xs text-on-inverse portrait:max-sm:block">{stage.rotateHint}</p>
      {showStrip && (
        <ul aria-label={t.classroom.people} className="absolute inset-e-2 bottom-8 flex max-h-[45%] flex-col gap-1.5 overflow-y-auto">
          {strip.map((tile) => (
            <VideoTile key={tile.key} tile={tile} attach={attach} action={actionFor(tile)} className="aspect-video min-h-0 w-28 shrink-0 sm:w-40" />
          ))}
        </ul>
      )}
    </>
  );
}
