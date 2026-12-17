import { useState } from 'react';
import type {
  RequestAnswerProps,
  RequestAnswerState,
  RequestAnswerStep,
} from './request-answer.types';

/**
 * The answer's steps, the same on web and phone: accept asks once before it moves the lesson,
 * decline takes an optional note (trimmed); either then sends and returns to both answers.
 */
export function useRequestAnswerState(p: RequestAnswerProps): RequestAnswerState {
  const [step, setStep] = useState<RequestAnswerStep>('choose');
  const [note, setNote] = useState('');
  const back = () => setStep('choose');
  return {
    ...{ step, note, setNote, ask: setStep, back },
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
