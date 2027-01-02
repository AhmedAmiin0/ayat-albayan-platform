import { CamNotice } from '../CamNotice';
import { MicNotice } from '../MicNotice';
import type { RoomLiveProps } from '../RoomLive.types';
import { cardShown } from './device-card.helpers';

/** One notice at a time. */
export function DeviceCard({ controls }: Pick<RoomLiveProps, 'controls'>) {
  const { cam, mic } = cardShown(controls);
  if (cam) {
    return (
      <CamNotice
        off={cam}
        onFix={controls.turnCamOn}
        onSettings={controls.openCamSettings}
        onClose={controls.closeCamNotice}
      />
    );
  }
  if (!mic) return null;
  return (
    <MicNotice
      off={mic}
      onFix={controls.turnMicOn}
      onSettings={controls.openMicSettings}
      onClose={controls.closeMicNotice}
    />
  );
}
