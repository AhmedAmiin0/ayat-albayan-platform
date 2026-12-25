import { useRef, useState, type ActionDispatch } from 'react';
import { keptAnswer } from '../model/mic-problem';
import type { CamMic } from '../model/mic.types';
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
  return {
    answer,
    seen: (now) => keep(keptAnswer(latest.current, now)),
    ask: async () => keep(await media.ask()),
    askMic: async () => {
      const mic = await media.askMic();
      dispatch({ type: 'rechecked', answer: keep({ ...latest.current, mic }) });
      return mic;
    },
  };
}
