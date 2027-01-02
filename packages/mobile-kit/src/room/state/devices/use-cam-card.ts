import { useState } from 'react';
import { mediaRefusal } from '../../model/mic';
import type { CamOff, MediaAnswer, MicProblem } from '../../model/mic';

type Card = Omit<CamOff, 'trying'> | null;

interface CamCardInput {
  camOn: boolean;
  /** What the phone answers for the camera now. */
  answer: MediaAnswer;
  report: (problem: MicProblem | null) => void;
}

const isRefusal = (problem: MicProblem): boolean => mediaRefusal.safeParse(problem).success;

/** After the visit to the settings the phone may ask again: «blocked» is then only «denied». */
const problemNow = (problem: MicProblem, answer: MediaAnswer): MicProblem =>
  isRefusal(problem) && answer === 'denied' ? 'denied' : problem;

/** Why one's own camera is off though it was asked for. On since, that is over. */
export function useCamCard({ camOn, answer, report }: CamCardInput) {
  const [card, setCard] = useState<Card>(null);
  const [trying, setTrying] = useState(false);
  const [was, setWas] = useState(camOn);
  if (was !== camOn) {
    setWas(camOn);
    if (camOn) setCard(null);
  }
  const hears = (problem: MicProblem | null, pressed: boolean) => {
    setTrying(false);
    setCard((old) => problem && { problem, pressed, said: (old?.said ?? 0) + 1 });
    report(problem);
  };
  return {
    camOff: card && !camOn ? { ...card, trying, problem: problemNow(card.problem, answer) } : null,
    tries: () => setTrying(true),
    /** `pressed`: it answers one's own press on the camera. */
    hears,
    /** Off without a press. One's own try that still runs answers for itself. */
    lost: () => {
      if (!trying) hears('failed', false);
    },
    /** The microphone was pressed since, so its own card comes first. */
    stepBack: () => setCard((old) => old && { ...old, pressed: false }),
    /** Allowed since: a refusal is over, a camera that did not start is not. */
    allowed: () => setCard((old) => (old && isRefusal(old.problem) ? null : old)),
    clear: () => {
      setTrying(false);
      setCard(null);
    },
  };
}
