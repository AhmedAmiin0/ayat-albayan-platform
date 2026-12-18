import { t } from '@ab/web-kit/lib/i18n/i18n';
import { RoomButton } from '@ab/web-kit/classroom/room/components/RoomButton';
import type { BackToRoomProps } from './BackToRoom.types';

/** «إرجاع» over a tile this viewer enlarged: back to the room's own layout. */
export function BackToRoom({ stage, enlarge }: BackToRoomProps) {
  if (!stage || !enlarge || enlarge.focused !== stage.key) return null;
  return (
    <RoomButton
      icon="back"
      label={t.classroom.video.back}
      data-testid="big-view-back"
      className="mb-2"
      onClick={() => enlarge.toggle(stage.key)}
    />
  );
}
