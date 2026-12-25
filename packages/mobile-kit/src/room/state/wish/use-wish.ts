import { useEffect, useState } from 'react';
import type { DeviceMemory, MediaWish } from '../../model/room-types';
import type { Wish } from './wish.types';

interface WishInput {
  devices: DeviceMemory;
  /** Opened from the lesson-started push: straight in with the microphone on. */
  direct: boolean;
  /** The family's room: the kept choice skips the preview (the staff see it every time). */
  remember: boolean;
}

/** The kept choice: undefined until it is read, null when none was ever kept. */
type Kept = MediaWish | null | undefined;

const BOTH: MediaWish = { mic: true, cam: true };

/** The microphone on, the camera as last chosen (off when never chosen). */
const pushWish = (kept: Kept): MediaWish => ({ mic: true, cam: kept?.cam ?? false });

/** Before any press; no camera opens in the family's room until its kept choice is read. */
function startWish({ direct, remember }: Omit<WishInput, 'devices'>, kept: Kept): MediaWish {
  if (direct) return pushWish(kept);
  if (!remember) return BOTH;
  return kept === undefined ? pushWish(kept) : (kept ?? BOTH);
}

export function useWish({ devices, direct, remember }: WishInput): Wish {
  const [kept, setKept] = useState<Kept>(undefined);
  const [pressed, setPressed] = useState<MediaWish | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  useEffect(() => {
    let live = true;
    void devices.load().then((choice) => {
      if (live) setKept(choice);
    });
    return () => {
      live = false;
    };
  }, [devices]);
  const wanted = pressed ?? startWish({ direct, remember }, kept);
  return {
    wanted,
    ready: kept !== undefined,
    straight: direct || (remember && (confirmed || Boolean(kept))),
    press: (part) => setPressed((was) => ({ ...(was ?? wanted), ...part })),
    confirm: (camShown) => {
      const choice = { mic: wanted.mic, cam: camShown };
      setConfirmed(true);
      setPressed(choice);
      void devices.save(choice);
    },
  };
}
