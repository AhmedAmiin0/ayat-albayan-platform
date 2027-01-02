import { useState } from 'react';
import type { AudioOutput } from '../model/audio-output';
import type { CamMic, JoinProblems, MediaAnswer, MicProblem } from '../model/mic';
import type { CamMicAnswer, RoomClient, RoomPlatform, RoomSnapshot } from '../model/room-types';
import { useByStaff, useRoomCam, useRoomMic } from './devices';
import type { Wish } from './wish';

interface ControlsInput {
  client: RoomClient;
  platform: RoomPlatform;
  snap: RoomSnapshot;
  access: CamMic;
  wish: Pick<Wish, 'press' | 'cameraOn'>;
  reportCam: (problem: MicProblem | null) => void;
}

type Rechecks = Record<'mic' | 'cam', { recheck: (answer: MediaAnswer) => void }>;

/** Each permission check, on opening and back in the app, reaches both devices. */
const recheckOf =
  (devices: Rechecks) =>
  (answer: CamMicAnswer): void => {
    devices.mic.recheck(answer.mic);
    devices.cam.recheck(answer.cam);
  };

/** Joining never forces an output; `reset` per join, as each starts with no one's mute on it. */
export function useRoomControls({ client, platform, snap, access, wish, ...cams }: ControlsInput) {
  const { audio, media } = platform;
  const { tellsRefusal } = media;
  const mic = useRoomMic({
    client,
    micOn: snap.micOn,
    access,
    tellsRefusal,
    report: platform.reportMicOff,
  });
  const cam = useRoomCam({ client, snap, access, wish, tellsRefusal, report: cams.reportCam });
  const [output, setOutput] = useState<AudioOutput | null>(null);
  const muted = useByStaff(snap.micOn, snap.status === 'connected');
  /** One's own try answers the staff's mute, so their notice goes and never returns with it. */
  const turnMicOn = () => {
    wish.press({ mic: true });
    muted.clear();
    cam.stepBack();
    void mic.turnOn();
  };
  const turnMicOff = () => {
    wish.press({ mic: false });
    muted.closingSelf();
    void client.setMic(false);
  };
  return {
    output,
    front: snap.front,
    mutedByStaff: muted.byStaff,
    micOff: mic.off,
    turnMicOn,
    openMicSettings: mic.openSettings,
    closeMicNotice: mic.clear,
    toggleMic: snap.micOn ? turnMicOff : turnMicOn,
    ...cam.controls,
    nextOutput: async () => setOutput(await audio.next(output)),
    recheck: recheckOf({ mic, cam }),
    openLateCamera: cam.openLate,
    reviveCamera: cam.revive,
    joined: async (off: JoinProblems) => {
      mic.settle(off.mic);
      if (off.cam) cam.settle(off.cam);
      setOutput(await audio.current());
    },
    reset: () => {
      muted.clear();
      mic.clear();
      cam.clear();
    },
  };
}
