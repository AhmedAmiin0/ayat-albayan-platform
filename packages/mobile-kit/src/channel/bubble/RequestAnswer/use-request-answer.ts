import { useState } from 'react';
import type {
  RequestAnswerProps,
  RequestAnswerStep,
  RequestAnswerView,
} from './RequestAnswer.types';

/** One step at a time: accept asks once, decline takes an optional note; either then sends. */
export function useRequestAnswer(p: RequestAnswerProps): RequestAnswerView {
  const [step, setStep] = useState<RequestAnswerStep>('choose');
  const [note, setNote] = useState('');
  const back = () => setStep('choose');
  return {
    step,
    note,
    setNote,
    ask: setStep,
    back,
    accept: () => {
      back();
      p.onAccept();
    },
    decline: () => {
      back();
      p.onDecline(note.trim());
    },
  };
}
