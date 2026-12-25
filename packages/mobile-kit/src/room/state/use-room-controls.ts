import { useState } from 'react';
import type { AudioOutput } from '../model/audio-output';
import type { CamMic, MicProblem } from '../model/mic.types';
import type { RoomClient, RoomPlatform, RoomSnapshot } from '../model/room-types';
import { useRoomMic } from './use-room-mic';
import type { Wish } from './wish';

interface ControlsInput {
  client: RoomClient;
  platform: RoomPlatform;
  snap: RoomSnapshot;
  access: CamMic;
  press: Wish['press'];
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
 * Joining never forces an output; `reset` per join since each join starts on the front camera
 * and with no one's mute on it.
 */
export function useRoomControls({ client, platform, snap, access, press }: ControlsInput) {
  const { audio } = platform;
  const mic = useRoomMic({
    client,
    micOn: snap.micOn,
    askMic: access.askMic,
    report: platform.reportMicOff,
  });
  const [output, setOutput] = useState<AudioOutput | null>(null);
  const [front, setFront] = useState(true);
  const muted = useMutedByStaff(snap.micOn, snap.status === 'connected');
  /** One's own try answers the staff's mute, so their notice goes and never returns with it. */
  const turnMicOn = () => {
    press({ mic: true });
    muted.clear();
    void mic.turnOn();
  };
  const turnMicOff = () => {
    press({ mic: false });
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
    toggleCam: () => {
      press({ cam: !snap.camOn });
      void client.setCamera(!snap.camOn);
    },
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
