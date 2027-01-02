import { t } from '@ab/web-kit/lib/i18n/i18n';
import { RoomButton } from '@ab/web-kit/classroom/room/components/RoomButton';
import type { MediaButtonsProps } from './MediaButtons.types';
import { C } from './media-buttons.helpers';

/**
 * One's own microphone and camera, and on a phone with two cameras the turn from front to back.
 * Blocked sound has its own strip over the stage (AudioStrip), not a button here.
 */
export function MediaButtons({ room, round }: MediaButtonsProps) {
  const { micOn, camOn, camTurn } = room.snap;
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
      {camOn && camTurn !== 'none' && (
        <RoomButton
          icon="turn"
          round={round}
          short={C.switchCamera}
          label={C.switchCamera}
          aria-busy={camTurn === 'busy'}
          onClick={room.turnCamera}
        />
      )}
    </>
  );
}
