import { CamNotice } from '../CamNotice';
import { MicNotice } from '../MicNotice';
import type { RoomLiveProps } from '../RoomLive.types';

/** One notice at a time: the camera's answers a press just now, so it stands before the other. */
export function DeviceCard({ controls }: Pick<RoomLiveProps, 'controls'>) {
  if (controls.camOff) {
    return (
      <CamNotice
        off={controls.camOff}
        onFix={controls.turnCamOn}
        onSettings={controls.openCamSettings}
        onClose={controls.closeCamNotice}
      />
    );
  }
  if (!controls.micOff) return null;
  return (
    <MicNotice
      off={controls.micOff}
      onFix={controls.turnMicOn}
      onSettings={controls.openMicSettings}
      onClose={controls.closeMicNotice}
    />
  );
}
