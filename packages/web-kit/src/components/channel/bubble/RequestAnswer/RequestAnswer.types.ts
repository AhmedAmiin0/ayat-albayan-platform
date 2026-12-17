import type { RequestAnswerProps as SharedProps, RequestAnswerState } from '@ab/client-core';
import type { RefObject } from 'react';

/** The shared answer contract (the phone kit takes the same). */
export type RequestAnswerProps = SharedProps;

export interface RequestAnswerView extends RequestAnswerState {
  /** The answer's frame: focus moves to it when a step replaces the pressed button. */
  focusRef: RefObject<HTMLDivElement | null>;
}
