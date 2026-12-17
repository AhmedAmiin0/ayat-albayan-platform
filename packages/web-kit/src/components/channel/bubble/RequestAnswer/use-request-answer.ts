import { useRef, useState } from 'react';
import { useFocusOnChange } from '@ab/web-kit/components/ui/overlay/use-focus-on-change';
import type {
  RequestAnswerProps,
  RequestAnswerStep,
  RequestAnswerView,
} from './RequestAnswer.types';

/** One step at a time: accept asks once, decline takes an optional note; either then sends. */
export function useRequestAnswer(p: RequestAnswerProps): RequestAnswerView {
  const [step, setStep] = useState<RequestAnswerStep>('choose');
  const [note, setNote] = useState('');
  const focusRef = useRef<HTMLDivElement>(null);
  useFocusOnChange(focusRef, step);
  const back = () => setStep('choose');
  return {
    step,
    focusRef,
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
