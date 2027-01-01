import { useEffect, useState } from 'react';
import type { DeviceChoice, DeviceMemory } from '../../model/device-memory.types';
import type { CamMicAnswer, MediaWish } from '../../model/room-types';
import { cameraChosen, choiceAt, complete, keptForNext, knownWish, startWish } from './kept';
import type { Entry, Kept, Wish } from './wish.types';

interface KeptInput {
  devices: DeviceMemory;
  /** Only a lesson writes the choice: what is done in a meeting never reaches the lessons. */
  keeps: boolean;
}

interface WishInput extends Entry, KeptInput {
  /** What the phone allows now. */
  allowed: CamMicAnswer;
}

/** The kept choice as it is read, and what is written into it. */
function useKept({ devices, keeps }: KeptInput) {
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
  const save = async (choice: DeviceChoice) => {
    if (!keeps) return;
    setKept(choice);
    await devices.save(choice);
  };
  const allowCamera = async () => {
    setKept(cameraChosen);
    const before = await devices.load();
    const now = cameraChosen(before);
    if (now && now !== before) await save(now);
  };
  /** Read again where the first reading has not answered yet. */
  const read = () => (kept === undefined ? devices.load() : Promise.resolve(kept));
  return { kept, allowCamera, read, save };
}

export function useWish({ devices, keeps, allowed, ...entry }: WishInput): Wish {
  const { kept, allowCamera, read, save } = useKept({ devices, keeps });
  const [pressed, setPressed] = useState<Partial<MediaWish>>({});
  const [chosen, setChosen] = useState<Partial<MediaWish>>({});
  const [entered, setEntered] = useState(false);
  const wanted = { ...startWish(entry, kept), ...pressed };
  const press = (part: Partial<MediaWish>) => setPressed((was) => ({ ...was, ...part }));
  const keepChoice = async (camShown: boolean) =>
    save(choiceAt({ entry, kept: await read(), chosen, camShown }));
  return {
    wanted,
    known: knownWish(wanted, pressed, kept),
    ready: kept !== undefined,
    remembers: keeps && keptForNext(entry, allowed),
    straight:
      entry.direct || (entry.remember && (entered || complete(kept, allowed.cam === 'granted'))),
    choose: (part) => {
      press(part);
      setChosen((was) => ({ ...was, ...part }));
    },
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
