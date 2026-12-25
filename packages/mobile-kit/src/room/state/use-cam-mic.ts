import { useRef, useState, type ActionDispatch } from 'react';
import { keptAnswer } from '../model/mic';
import type { CamMic } from '../model/mic';
import type { PhaseEvent } from '../model/room-phase';
import type { CamMicAnswer, RoomPlatform } from '../model/room-types';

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
  const question = useRef<Promise<CamMicAnswer> | null>(null);
  // Android answers a second question at once with nothing, which would read as blocked.
  const oneAtATime = (put: () => Promise<CamMicAnswer>) => {
    question.current ??= put().finally(() => {
      question.current = null;
    });
    return question.current;
  };
  const askBoth = async () => keep(await media.ask());
  const askOne = async () => {
    const mic = await media.askMic();
    const now = keep({ ...latest.current, mic });
    dispatch({ type: 'rechecked', answer: now });
    return now;
  };
  return {
    answer,
    now: () => latest.current,
    seen: (now) => keep(keptAnswer(latest.current, now)),
    ask: () => oneAtATime(askBoth),
    askMic: async () => (await oneAtATime(askOne)).mic,
    camAllowed: async () =>
      latest.current.cam === 'granted' || (await oneAtATime(askBoth)).cam === 'granted',
  };
}
