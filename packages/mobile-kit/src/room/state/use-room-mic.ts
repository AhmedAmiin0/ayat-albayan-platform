import { useRef, useState } from 'react';
import { Linking, Platform } from 'react-native';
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
type Why = MicOff['problem'];
type Heard = (next: MicProblem | null) => void;

/** The answer to one's own try or to joining: read out each time. */
const answered =
  (next: MicProblem | null) =>
  (was: Off): Off =>
    next && { problem: next, said: (was?.said ?? 0) + 1 };

/** The answer to a try no one asked for: the notice changes only if there is one, and in place. */
const corrected =
  (next: Why | null) =>
  (was: Off): Off =>
    was && next && { ...was, problem: next };

const REFUSED: readonly Why[] = ['denied', 'blocked'];

/** iOS answers granted to every check, so only Android can tell that a refusal is over. */
const allowedSince = (off: Off, mic: MediaAnswer) =>
  Platform.OS === 'android' && off !== null && REFUSED.includes(off.problem) && mic === 'granted';

/** Each reason once per visit, however often it is met. */
function useReportOnce(report: RoomMicInput['report']) {
  const reported = useRef(new Set<MicProblem>());
  return (next: MicProblem | null) => {
    if (!next || reported.current.has(next)) return;
    reported.current.add(next);
    report(next);
  };
}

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
  // Gone to the settings from the notice: the one way it comes on without a press in the room.
  const trip = useRef(false);
  const reportOnce = useReportOnce(report);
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
    openSettings: () => {
      trip.current = true;
      void Linking.openSettings();
    },
    clear: () => {
      trip.current = false;
      setOff(null);
      setTrying(false);
    },
    /**
     * Back in the app. Allowed on that trip, the microphone comes on; allowed any other way (a
     * voice note in the chat asks the same question), it stays off until the button is pressed.
     */
    recheck: (mic: MediaAnswer) => {
      const back = trip.current;
      trip.current = false;
      if (trying || !allowedSince(off, mic)) return;
      if (back) void attempt(correct);
      else setOff(corrected('off'));
    },
  };
}
