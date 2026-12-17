import { useRequestAnswerState } from '@ab/client-core';
import { useRef } from 'react';
import { useFocusOnChange } from '@ab/web-kit/components/ui/overlay/use-focus-on-change';
import type { RequestAnswerProps, RequestAnswerView } from './RequestAnswer.types';

/** The shared answer steps; focus follows a step that replaces the pressed button. */
export function useRequestAnswer(p: RequestAnswerProps): RequestAnswerView {
  const state = useRequestAnswerState(p);
  const focusRef = useRef<HTMLDivElement>(null);
  useFocusOnChange(focusRef, state.step);
  return { ...state, focusRef };
}
