import { InAppNotice } from '@ab/web-kit/classroom/flow/InAppNotice';
import {
  BrowserQuestion,
  DeviceTroubles,
  troubleSteps,
} from '@ab/web-kit/classroom/room/device-trouble';
import { FormAlert } from '@ab/web-kit/components/ui/form/FormAlert';
import type { RoomNoticesProps } from './RoomNotices.types';

/**
 * What keeps the person from being seen and heard here, over the stage. A refused device's notice
 * shows the way to Chrome itself, so the in-app browser's own one waits behind it.
 */
export function RoomNotices({ room, inApp }: RoomNoticesProps) {
  const ua = navigator.userAgent;
  const refused = troubleSteps(room.troubles, ua) !== null;
  return (
    <>
      {inApp && !refused && (
        <InAppNotice ua={ua} href={window.location.href} onLeave={room.leave} {...inApp} />
      )}
      {room.snap.opening && <BrowserQuestion />}
      <DeviceTroubles
        troubles={room.troubles}
        onRetry={room.retryDevices}
        onLeave={room.leave}
        onClose={room.closeTroubles}
      />
      {room.notes.map((n) => (
        <FormAlert key={n}>{n}</FormAlert>
      ))}
    </>
  );
}
