import type {
  RequestAnswerProps,
  RequestAnswerView,
} from '@ab/web-kit/components/channel/bubble/RequestAnswer/RequestAnswer.types';

/** The answer's current step: both answers, the accept confirm, or the decline note. */
export type RequestStepProps = RequestAnswerProps & Omit<RequestAnswerView, 'focusRef'>;
