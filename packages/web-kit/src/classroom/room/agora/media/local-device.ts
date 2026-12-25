import type { ILocalTrack } from 'agora-rtc-sdk-ng/esm';
import { inTurn } from '@ab/web-kit/classroom/room/agora/wire';
import type { DeviceKit, DevicePorts, LocalDevice } from './media.types';
import { trackSlot } from './track-slot';

const succeeds = (job: Promise<void>): Promise<boolean> =>
  job.then(
    () => true,
    () => false,
  );

/** A device opened on first use and published; its taps are done one after another. */
export function localDevice<T extends ILocalTrack>(
  kit: DeviceKit<T>,
  ports: DevicePorts,
): LocalDevice<T> {
  const turn = inTurn();
  let on = false;

  /** Unplugged: go on with the default device, as LiveKit does, or show it closed. */
  const lost = () =>
    void turn(async () => {
      const wasOn = on;
      await slot.drop();
      on = wasOn && (await succeeds(slot.open()));
      ports.changed();
    });
  const slot = trackSlot(kit, ports, lost);

  return {
    set: (next, deviceId) =>
      turn(async () => {
        await slot.turn(next, deviceId);
        on = next;
        ports.changed();
      }),
    isOn: () => on,
    track: slot.track,
    close: () => {
      on = false;
      slot.close();
    },
  };
}
