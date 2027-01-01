import { useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { mediaRefusal, problemAfter, problemOf } from '../../model/mic';
import type { CamMic, MediaAnswer, MicOff, MicOffWhy, MicProblem } from '../../model/mic';
import { closedBy } from '../../model/room-phase';
import type { RoomClient, RoomPlatform } from '../../model/room-types';

interface RoomMicInput {
  client: RoomClient;
  micOn: boolean;
  access: Pick<CamMic, 'answer' | 'askMic' | 'openSettings'>;
  /** Without it a check never says that a refusal is over. */
  tellsRefusal: boolean;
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
  (next: MicOffWhy | null) =>
  (was: Off): Off =>
    was && next && { ...was, problem: next };

/** The notice goes with its button, so a screen reader is told that it worked. */
const sayOn = () => AccessibilityInfo.announceForAccessibility(t.mobileRoom.mic.on);

/** The card is up for the phone's refusal, not for a microphone that did not start. */
const isRefusal = (off: Off) => mediaRefusal.safeParse(off?.problem).success;

/** Another question may have been answered since: a second «no» leaves only the settings. */
const problemNow = (problem: MicOffWhy, mic: MediaAnswer): MicOffWhy =>
  problem === 'denied' && mic === 'blocked' ? 'blocked' : problem;

/** Each reason once per visit, however often it is met. */
function useReportOnce(report: RoomMicInput['report']) {
  const reported = useRef(new Set<MicProblem>());
  return (next: MicProblem | null) => {
    if (!next || reported.current.has(next)) return;
    reported.current.add(next);
    report(next);
  };
}

/** Why it is off. On or off since, that is over, so a later mute never brings it back. */
function useOff(micOn: boolean, report: RoomMicInput['report']) {
  const [off, setOff] = useState<Off>(null);
  const [was, setWas] = useState(micOn);
  if (was !== micOn) {
    setWas(micOn);
    setOff(null);
  }
  const reportOnce = useReportOnce(report);
  const hears =
    (turnTo: typeof answered): Heard =>
    (next) => {
      setOff(turnTo(next));
      reportOnce(next);
    };
  return { off, setOff, hears };
}

/** One's own microphone in the room: turning it on, and why it is off when it should be on. */
export function useRoomMic({ client, micOn, access, tellsRefusal, report }: RoomMicInput) {
  const { off, setOff, hears } = useOff(micOn, report);
  const [trying, setTrying] = useState(false);
  // Gone to the settings from the notice: the one way it comes on without a press in the room.
  const trip = useRef(false);
  // Its own box closing is a return to the app too, which must not touch the notice.
  const running = useRef(false);
  const closed = () => closedBy(client.snapshot().status) !== undefined;
  const tryOn = async (heard: Heard) => {
    const refused = problemOf(await access.askMic());
    // The room may close while the phone's question is up: never a microphone behind it.
    if (closed()) return;
    const next = refused ?? problemAfter(await client.setMic(true));
    if (closed()) return;
    heard(next);
    if (off && !next) sayOn();
  };
  const attempt = (heard: Heard) => {
    if (closed()) return Promise.resolve();
    running.current = true;
    return tryOn(heard).finally(() => {
      running.current = false;
    });
  };
  return {
    off:
      off && !micOn
        ? { ...off, trying, problem: problemNow(off.problem, access.answer.mic) }
        : null,
    settle: hears(answered),
    turnOn: () => {
      setTrying(true);
      return attempt(hears(answered)).finally(() => setTrying(false));
    },
    openSettings: () => {
      trip.current = true;
      access.openSettings();
    },
    clear: () => {
      trip.current = false;
      running.current = false;
      setOff(null);
      setTrying(false);
    },
    /**
     * Back in the app. After that trip the phone is asked, as its check cannot tell «ask every
     * time» from blocked, and once allowed the microphone comes on. Allowed any other way (a voice
     * note in the chat asks the same question), it stays off until the button is pressed.
     */
    recheck: (mic: MediaAnswer) => {
      const back = trip.current;
      trip.current = false;
      if (running.current || !tellsRefusal || !isRefusal(off)) return;
      if (back) void attempt(hears(corrected));
      else if (mic === 'granted') setOff(corrected('off'));
    },
  };
}
