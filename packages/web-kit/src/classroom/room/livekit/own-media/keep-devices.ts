import type { MediaDevice, MediaFailure } from '@ab/web-kit/classroom/room/components/room-types';
import { isHandheld } from './handheld';
import type { DeviceKeeper, KeptDevice } from './own-media.types';
import { reopener } from './reopener';

/**
 * livekit-client sends black from a phone's camera 5 s after the page was left, and opens it on
 * return without hearing of a failure. Closed by us just before, others see a closed camera
 * meanwhile, and its opening is ours to repeat and to tell.
 */
const AWAY_MS = 4000;

/** The time livekit-client's own restart of a device gets before we look at it again. */
const SETTLE_MS = 3000;

const isHidden = (): boolean => document.visibilityState === 'hidden';

/**
 * Keeps one's own devices open through what nobody pressed: a phone that leaves the page and comes
 * back, and a device the system takes away.
 */
export function keepDevices(
  kept: Readonly<Record<MediaDevice, KeptDevice>>,
  lost: (loss: MediaFailure) => void,
): DeviceKeeper {
  const again = { mic: reopener(kept.mic, lost), cam: reopener(kept.cam, lost) };
  const both = ['mic', 'cam'] as const;
  const leavable = isHandheld(navigator);
  let timer: ReturnType<typeof setTimeout> | undefined;

  const reviveDead = () =>
    both
      .filter((device) => kept[device].isDead())
      .forEach((device) => {
        again[device].park();
        again[device].resume();
      });
  const closeSoon = () => {
    clearTimeout(timer);
    timer = setTimeout(again.cam.park, AWAY_MS);
  };
  const hide = () => {
    both.forEach((device) => again[device].pause());
    closeSoon();
  };
  const show = () => {
    reviveDead();
    both.forEach((device) => again[device].resume());
    timer = setTimeout(reviveDead, SETTLE_MS);
  };
  const seen = () => {
    clearTimeout(timer);
    (isHidden() ? hide : show)();
  };
  if (leavable) document.addEventListener('visibilitychange', seen);

  return {
    lost: (device) => {
      again[device].want();
      if (!leavable || !isHidden()) again[device].resume();
    },
    opened: () => {
      if (leavable && isHidden()) closeSoon();
    },
    pressed: (device) => again[device].forget(),
    stop: () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', seen);
      both.forEach((device) => again[device].forget());
    },
  };
}
