import { t } from '@ab/web-kit/lib/i18n/i18n';
import { RoomButton } from '@ab/web-kit/classroom/room/components/RoomButton';
import type { MediaButtonsProps } from './MediaButtons.types';
import { C } from './media-buttons.helpers';

/**
 * One's own microphone and camera. The camera's turn is on one's own picture (TurnCamera), and
 * blocked sound has its own strip over the stage (AudioStrip): a phone's bar keeps to one row.
 */
export function MediaButtons({ room, round }: MediaButtonsProps) {
  const { micOn, camOn } = room.snap;
  return (
    <>
      <RoomButton
        icon="mic"
        on={micOn}
        round={round}
        short={C.mute}
        label={micOn ? t.classroom.micOff : t.classroom.micOn}
        onClick={room.toggleMic}
      />
      <RoomButton
        icon="cam"
        on={camOn}
        round={round}
        short={C.camera}
        label={camOn ? t.classroom.camOff : t.classroom.camOn}
        onClick={room.toggleCamera}
      />
    </>
  );
}
