import type { RequestAnswerProps as SharedProps, RequestAnswerState } from '@ab/client-core';

/** The shared answer contract (the web kit takes the same). */
export type RequestAnswerProps = SharedProps;

export type RequestAnswerView = RequestAnswerState;
