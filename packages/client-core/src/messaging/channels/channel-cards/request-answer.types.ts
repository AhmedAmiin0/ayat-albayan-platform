import type { ChannelCardBubbleProps } from './card-bubble.types';

/** A family reschedule request's two answers, in a chat card or the teacher's lesson panel. */
export interface RequestAnswerProps {
  onAccept: () => void;
  /** `note`: what the teacher typed for the family; empty sends none. */
  onDecline: NonNullable<ChannelCardBubbleProps['onDecline']>;
  /** An answer on its way: both answers wait. */
  pending?: boolean | undefined;
}

/** Both answers, the accept confirm, or the decline note. */
export type RequestAnswerStep = 'choose' | 'accept' | 'decline';

export interface RequestAnswerState {
  step: RequestAnswerStep;
  note: string;
  setNote: (note: string) => void;
  /** Opens the accept confirm or the decline note. */
  ask: (step: RequestAnswerStep) => void;
  back: () => void;
  accept: () => void;
  decline: () => void;
}
