import { InAppNotice } from '@ab/web-kit/classroom/flow/InAppNotice';
import {
  BrowserQuestion,
  ClosedByStaff,
  DeviceTroubles,
  isRefused,
} from '@ab/web-kit/classroom/room/device-trouble';
import { FormAlert } from '@ab/web-kit/components/ui/form/FormAlert';
import type { RoomNoticesProps } from './RoomNotices.types';

/**
 * What keeps the person from being seen and heard here, over the stage. A refused device's notice
 * shows the way out of an app's own browser itself, so the in-app notice waits behind it.
 */
export function RoomNotices({ room, inApp }: RoomNoticesProps) {
  return (
    <>
      {inApp && !isRefused(room.troubles) && (
        <InAppNotice
          ua={navigator.userAgent}
          href={window.location.href}
          onLeave={room.leave}
          {...inApp}
        />
      )}
      {room.snap.opening && <BrowserQuestion />}
      <ClosedByStaff room={room} />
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
