import { useState } from 'react';
import { mediaRefusal } from '../../model/mic';
import type { CamMic, CamOff, MediaAnswer, MediaRefusal } from '../../model/mic';
import type { RoomClient } from '../../model/room-types';
import type { Wish } from '../wish';

interface RoomCamInput {
  client: RoomClient;
  camOn: boolean;
  access: CamMic;
  wish: Pick<Wish, 'press' | 'cameraOn'>;
  /** Without it a check never says that a refusal is over. */
  tellsRefusal: boolean;
}

type Ports = Pick<RoomCamInput, 'client' | 'access' | 'wish'>;

const refusalIn = (answer: MediaAnswer): MediaRefusal | null =>
  mediaRefusal.safeParse(answer).data ?? null;

/**
 * Turned on only once the phone allows it, asked like the microphone: one question at a time. Only
 * an «allow» of that question reaches later lessons; a press alone counts for this visit. Answers
 * why the phone refused it: an iPhone does so only as the camera starts, and never asks twice.
 */
async function turnCam(on: boolean, { client, access, wish }: Ports): Promise<MediaRefusal | null> {
  const asks = on && access.now().cam !== 'granted';
  if (asks && !(await access.camAllowed())) return refusalIn(access.now().cam);
  if (asks) wish.cameraOn();
  else wish.press({ cam: on });
  return (await client.setCamera(on)) === 'refused' ? 'blocked' : null;
}

/** After the visit to the settings the phone may ask again: «blocked» is then only «denied». */
const problemNow = (problem: MediaRefusal, cam: MediaAnswer): MediaRefusal =>
  cam === 'denied' ? 'denied' : problem;

/** One's own camera in the room: its button, and why it stays off when the phone refuses it. */
export function useRoomCam({ client, camOn, access, wish, tellsRefusal }: RoomCamInput) {
  const [off, setOff] = useState<CamOff | null>(null);
  const clear = () => setOff(null);
  const turn = async (on: boolean) => {
    const problem = await turnCam(on, { client, access, wish });
    setOff((was) => problem && { problem, said: (was?.said ?? 0) + 1 });
  };
  return {
    controls: {
      camOff:
        off && !camOn ? { ...off, problem: problemNow(off.problem, access.answer.cam) } : null,
      toggleCam: () => void turn(!camOn),
      turnCamOn: () => void turn(true),
      openCamSettings: access.openSettings,
      closeCamNotice: clear,
    },
    clear,
    /** Allowed since: the notice is over, and the camera waits for its button. */
    recheck: (cam: MediaAnswer) => {
      if (tellsRefusal && cam === 'granted') setOff(null);
    },
  };
}
