import { useRequestAnswerState } from '@ab/client-core';
import type { RequestAnswerProps, RequestAnswerView } from './RequestAnswer.types';

/** The shared answer steps (useRequestAnswerState); the phone's input keeps its own focus. */
export function useRequestAnswer(p: RequestAnswerProps): RequestAnswerView {
  return useRequestAnswerState(p);
}
