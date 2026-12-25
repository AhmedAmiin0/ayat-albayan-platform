import { useRef, useState, type ActionDispatch } from 'react';
import { Linking } from 'react-native';
import { keptAnswer } from '../model/mic';
import type { CamMic } from '../model/mic';
import type { PhaseEvent } from '../model/room-phase';
import type { CamMicAnswer, RoomPlatform } from '../model/room-types';
import { useOneQuestion } from './use-one-question';

const NONE: CamMicAnswer = { mic: 'denied', cam: 'denied' };

export function useCamMic(
  media: RoomPlatform['media'],
  dispatch: ActionDispatch<[PhaseEvent]>,
): CamMic {
  const [answer, setAnswer] = useState<CamMicAnswer>(NONE);
  // Android's dialog resumes the app, so its answer and a check can both land before a render.
  const latest = useRef<CamMicAnswer>(NONE);
  const keep = (next: CamMicAnswer) => {
    latest.current = next;
    setAnswer(next);
    return next;
  };
  // Set by the settings button: what was blocked may be asked for again after that visit.
  const trip = useRef(false);
  const question = useOneQuestion(() => latest.current);
  const askBoth = async () => keep(await media.ask());
  const askOne = async (part: Promise<Partial<CamMicAnswer>>) => {
    const got = await part;
    const now = keep({ ...latest.current, ...got });
    dispatch({ type: 'rechecked' });
    return now;
  };
  const askMic = () => askOne(media.askMic().then((mic) => ({ mic })));
  const askCam = () => askOne(media.askCam().then((cam) => ({ cam })));
  /** Asks only for a device that is not allowed yet. */
  const allowed = async (device: keyof CamMicAnswer, put: () => Promise<CamMicAnswer>) =>
    latest.current[device] === 'granted' ? 'granted' : (await question.ask(put))[device];
  return {
    answer,
    now: () => latest.current,
    seen: (now) => {
      const fresh = trip.current;
      trip.current = false;
      return keep(fresh ? now : keptAnswer(latest.current, now));
    },
    ask: () => question.ask(askBoth),
    asking: question.asking,
    askMic: () => allowed('mic', askMic),
    camAllowed: async () => (await allowed('cam', askCam)) === 'granted',
    openSettings: () => {
      trip.current = true;
      void Linking.openSettings();
    },
  };
}
