import { MicNotice } from '../MicNotice';
import type { RoomLiveProps } from '../RoomLive.types';

export function MicCard({ controls }: Pick<RoomLiveProps, 'controls'>) {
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
