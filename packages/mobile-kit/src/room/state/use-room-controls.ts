import { useState } from 'react';
import type { AudioOutput } from '../model/audio-output';
import type { CamMic, MicProblem } from '../model/mic';
import type { RoomClient, RoomPlatform, RoomSnapshot } from '../model/room-types';
import { useRoomMic } from './use-room-mic';
import type { Wish } from './wish';

interface ControlsInput {
  client: RoomClient;
  platform: RoomPlatform;
  snap: RoomSnapshot;
  access: CamMic;
  wish: Pick<Wish, 'press' | 'cameraOn'>;
}

/**
 * Derived on the change, no effect; it clears once the microphone is on again, and on each join.
 * A mic that goes off with the connection (a leave or a drop) was not turned off by the staff.
 */
function useMutedByStaff(micOn: boolean, connected: boolean) {
  const [was, setWas] = useState(micOn);
  const [selfOff, setSelfOff] = useState(false);
  const [byStaff, setByStaff] = useState(false);
  if (was !== micOn) {
    setWas(micOn);
    setByStaff(was && !selfOff && connected);
    setSelfOff(false);
  }
  return { byStaff, mutingSelf: () => setSelfOff(true), clear: () => setByStaff(false) };
}

/**
 * Turned on only once the phone allows it, asked like the microphone: one question at a time. Only
 * an «allow» of that question reaches later lessons; a press alone counts for this visit.
 */
async function turnCam(on: boolean, ports: Pick<ControlsInput, 'client' | 'access' | 'wish'>) {
  const asks = on && ports.access.now().cam !== 'granted';
  if (asks && !(await ports.access.camAllowed())) return;
  if (asks) ports.wish.cameraOn();
  else ports.wish.press({ cam: on });
  await ports.client.setCamera(on);
}

/**
 * Joining never forces an output; `reset` per join since each join starts on the front camera
 * and with no one's mute on it.
 */
export function useRoomControls({ client, platform, snap, access, wish }: ControlsInput) {
  const { audio } = platform;
  const mic = useRoomMic({
    client,
    micOn: snap.micOn,
    access,
    tellsRefusal: platform.media.tellsRefusal,
    report: platform.reportMicOff,
  });
  const [output, setOutput] = useState<AudioOutput | null>(null);
  const [front, setFront] = useState(true);
  const muted = useMutedByStaff(snap.micOn, snap.status === 'connected');
  /** One's own try answers the staff's mute, so their notice goes and never returns with it. */
  const turnMicOn = () => {
    wish.press({ mic: true });
    muted.clear();
    void mic.turnOn();
  };
  const turnMicOff = () => {
    wish.press({ mic: false });
    muted.mutingSelf();
    void client.setMic(false);
  };
  return {
    output,
    front,
    mutedByStaff: muted.byStaff,
    micOff: mic.off,
    turnMicOn,
    openMicSettings: mic.openSettings,
    closeMicNotice: mic.clear,
    toggleMic: snap.micOn ? turnMicOff : turnMicOn,
    toggleCam: () => void turnCam(!snap.camOn, { client, access, wish }),
    switchCamera: async () => setFront(await client.switchCamera()),
    nextOutput: async () => setOutput(await audio.next(output)),
    recheckMic: mic.recheck,
    joined: async (micOff: MicProblem | null) => {
      mic.settle(micOff);
      setOutput(await audio.current());
    },
    reset: () => {
      setFront(true);
      muted.clear();
      mic.clear();
    },
  };
}
