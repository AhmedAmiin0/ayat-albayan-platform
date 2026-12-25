import { useRef, useState } from 'react';
import { problemAfter, problemOf } from '../model/mic-problem';
import type { CamMic, MicProblem } from '../model/mic.types';
import { closedBy } from '../model/room-phase';
import type { MediaAnswer, RoomClient, RoomPlatform } from '../model/room-types';

interface RoomMicInput {
  client: RoomClient;
  micOn: boolean;
  askMic: CamMic['askMic'];
  report: RoomPlatform['reportMicOff'];
}

/** One's own microphone in the room: turning it on, and why it is off when it should be on. */
export function useRoomMic({ client, micOn, askMic, report }: RoomMicInput) {
  const [problem, setProblem] = useState<MicProblem | null>(null);
  const [was, setWas] = useState(micOn);
  // On or off since: why it did not start is over, so a later mute never brings it back.
  if (was !== micOn) {
    setWas(micOn);
    setProblem(null);
  }
  const reported = useRef(new Set<MicProblem>());
  const settle = (next: MicProblem | null) => {
    setProblem(next);
    if (!next || reported.current.has(next)) return;
    reported.current.add(next);
    report(next);
  };
  const closed = () => closedBy(client.snapshot().status) !== undefined;
  const open = async () => {
    // Away during the try, so the same failure is said (and announced) again.
    setProblem(null);
    const next = problemAfter(await client.setMic(true));
    if (!closed()) settle(next);
  };
  const turnOn = async () => {
    const refused = problemOf(await askMic());
    // The room may close while the phone's question is up: never a microphone behind it.
    if (closed()) return;
    if (refused) settle(refused);
    else await open();
  };
  return {
    problem: micOn ? null : problem,
    settle,
    turnOn,
    clear: () => setProblem(null),
    /** Back in the app: allowed in the settings, so the microphone asked for comes on. */
    recheck: (mic: MediaAnswer) => {
      if (problem && problem !== 'failed' && mic === 'granted') void turnOn();
    },
  };
}
