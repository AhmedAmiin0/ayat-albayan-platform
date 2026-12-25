import { useEffect, useState } from 'react';
import type { DeviceMemory } from '../../model/device-memory.types';
import type { MediaWish } from '../../model/room-types';
import { cameraChosen, complete, startWish, type Entry, type Kept } from './kept';
import type { Wish } from './wish.types';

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
  return { kept, allowCamera };
}

export function useWish({ devices, camAllowed, ...entry }: WishInput): Wish {
  const { kept, allowCamera } = useKept(devices);
  const [pressed, setPressed] = useState<Partial<MediaWish>>({});
  const [camPressed, setCamPressed] = useState<boolean | undefined>(undefined);
  const [entered, setEntered] = useState(false);
  const wanted = { ...startWish(entry, kept), ...pressed };
  const press = (part: Partial<MediaWish>) => {
    setPressed((was) => ({ ...was, ...part }));
    setCamPressed((was) => part.cam ?? was);
  };
  return {
    wanted,
    ready: kept !== undefined,
    straight: entry.direct || (entry.remember && (entered || complete(kept, camAllowed))),
    press,
    allowCamera: () => void allowCamera(),
    lateCamera: () => {
      press({ cam: true });
      void allowCamera();
    },
    enter: (cam) => {
      setEntered(true);
      setPressed((was) => ({ ...was, cam }));
    },
    confirm: (camShown) => {
      const refused = camPressed ?? kept?.cam;
      void devices.save({ mic: wanted.mic, cam: camAllowed ? camShown : refused });
    },
  };
}
