import { useEffect, useState } from 'react';
import type { DeviceMemory } from '../../model/device-memory.types';
import type { MediaWish } from '../../model/room-types';
import { cameraChosen, complete, knownWish, startWish } from './kept';
import type { Entry, Kept, Wish } from './wish.types';

interface WishInput extends Entry {
  devices: DeviceMemory;
  /** The phone allows the camera now. */
  camAllowed: boolean;
}

/** The kept choice as it is read, and an «allow» written into it. */
function useKept(devices: DeviceMemory) {
  const [kept, setKept] = useState<Kept>(undefined);
  useEffect(() => {
    let live = true;
    void devices.load().then((choice) => {
      if (live) setKept(choice);
    });
    return () => {
      live = false;
    };
  }, [devices]);
  const allowCamera = async () => {
    setKept(cameraChosen);
    const before = await devices.load();
    const now = cameraChosen(before);
    if (now && now !== before) await devices.save(now);
  };
  /** Read again where the first reading has not answered yet; null once it has. */
  const unread = () => (kept === undefined ? devices.load() : Promise.resolve(null));
  return { kept, allowCamera, unread };
}

export function useWish({ devices, camAllowed, ...entry }: WishInput): Wish {
  const { kept, allowCamera, unread } = useKept(devices);
  const [pressed, setPressed] = useState<Partial<MediaWish>>({});
  const [camPressed, setCamPressed] = useState<boolean | undefined>(undefined);
  const [entered, setEntered] = useState(false);
  const wanted = { ...startWish(entry, kept), ...pressed };
  const press = (part: Partial<MediaWish>) => {
    setPressed((was) => ({ ...was, ...part }));
    setCamPressed((was) => part.cam ?? was);
  };
  const keepChoice = async (camShown: boolean) => {
    // Joined before it was read: what is not pressed stays as it was kept.
    const before = await unread();
    const { mic } = { ...wanted, ...before, ...pressed };
    await devices.save({ mic, cam: camShown || (camPressed ?? (before ?? kept)?.cam) });
  };
  return {
    wanted,
    known: knownWish(wanted, pressed, kept),
    ready: kept !== undefined,
    straight: entry.direct || (entry.remember && (entered || complete(kept, camAllowed))),
    press,
    allowCamera: () => void allowCamera(),
    cameraOn: () => {
      press({ cam: true });
      void allowCamera();
    },
    enter: (cam) => {
      setEntered(true);
      setPressed({ mic: wanted.mic, cam });
    },
    confirm: (camShown) => void keepChoice(camShown),
  };
}
