import { t } from '@ab/web-kit/lib/i18n/i18n';
import { RoomButton } from '@ab/web-kit/classroom/room/components/RoomButton';
import type { CheckControlsProps } from './CheckControls.types';
import { C } from './check-controls.helpers';
import { Picker } from './Picker';

/**
 * Under the preview: the microphone and camera switches (the room's own buttons, round with their
 * words on phones), then the device lists when there is a choice.
 */
export function CheckControls({ check }: CheckControlsProps) {
  const { mic, cam } = check;
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-start justify-center gap-3">
        <RoomButton
          icon="mic"
          on={mic.on}
          round
          short={t.mobileRoom.controls.mute}
          label={mic.on ? t.classroom.micOff : t.classroom.micOn}
          onClick={mic.toggle}
        />
        <RoomButton
          icon="cam"
          on={cam.on}
          round
          short={t.mobileRoom.controls.camera}
          label={cam.on ? t.classroom.camOff : t.classroom.camOn}
          onClick={cam.toggle}
        />
      </div>
      <div className="flex flex-wrap gap-3">
        <Picker control={mic} label={C.micPick} />
        <Picker control={cam} label={C.camPick} />
      </div>
    </div>
  );
}
