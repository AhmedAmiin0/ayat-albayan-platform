import { useRef, useState } from 'react';
import { problemAfter, problemOf } from '../model/mic-problem';
import type { CamMic, MicOff, MicProblem } from '../model/mic.types';
import { closedBy } from '../model/room-phase';
import type { MediaAnswer, RoomClient, RoomPlatform } from '../model/room-types';

interface RoomMicInput {
  client: RoomClient;
  micOn: boolean;
  askMic: CamMic['askMic'];
  report: RoomPlatform['reportMicOff'];
}

type Off = Omit<MicOff, 'trying'> | null;
type Heard = (next: MicProblem | null) => void;

/** The answer to one's own try or to joining: read out each time. */
const answered =
  (next: MicProblem | null) =>
  (was: Off): Off =>
    next && { problem: next, said: (was?.said ?? 0) + 1 };

/** The answer to a try no one asked for: the notice changes only if there is one, and in place. */
const corrected =
  (next: MicProblem | null) =>
  (was: Off): Off =>
    was && next && { ...was, problem: next };

/** The settings can only have helped with a refusal, not with a microphone that did not start. */
const helped = (off: Off, mic: MediaAnswer) =>
  off !== null && off.problem !== 'failed' && mic === 'granted';

/** One's own microphone in the room: turning it on, and why it is off when it should be on. */
export function useRoomMic({ client, micOn, askMic, report }: RoomMicInput) {
  const [off, setOff] = useState<Off>(null);
  const [trying, setTrying] = useState(false);
  const [was, setWas] = useState(micOn);
  // On or off since: why it did not start is over, so a later mute never brings it back.
  if (was !== micOn) {
    setWas(micOn);
    setOff(null);
  }
  const reported = useRef(new Set<MicProblem>());
  const reportOnce = (next: MicProblem | null) => {
    if (!next || reported.current.has(next)) return;
    reported.current.add(next);
    report(next);
  };
  const settle: Heard = (next) => {
    setOff(answered(next));
    reportOnce(next);
  };
  const correct: Heard = (next) => {
    setOff(corrected(next));
    reportOnce(next);
  };
  const closed = () => closedBy(client.snapshot().status) !== undefined;
  const attempt = async (heard: Heard) => {
    const refused = problemOf(await askMic());
    // The room may close while the phone's question is up: never a microphone behind it.
    if (closed()) return;
    const next = refused ?? problemAfter(await client.setMic(true));
    if (!closed()) heard(next);
  };
  return {
    off: off && !micOn ? { ...off, trying } : null,
    settle,
    turnOn: () => {
      setTrying(true);
      return attempt(settle).finally(() => setTrying(false));
    },
    clear: () => {
      setOff(null);
      setTrying(false);
    },
    /** Back in the app: allowed in the settings, so the microphone asked for comes on. */
    recheck: (mic: MediaAnswer) => {
      if (!trying && helped(off, mic)) void attempt(correct);
    },
  };
}
