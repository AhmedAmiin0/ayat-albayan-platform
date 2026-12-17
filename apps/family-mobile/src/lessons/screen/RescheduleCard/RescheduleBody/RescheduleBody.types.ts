import type { RescheduleState } from '@ab/client-core';
import type { PortalLesson, PortalStudent } from '@ab/shared';
import type { ClockOptions } from '@ab/time';

export interface RescheduleView {
  state: RescheduleState;
  /** The student's clock. */
  clock: ClockOptions;
  said: string | null;
  busy: boolean;
}

export interface RescheduleBodyProps {
  lesson: PortalLesson;
  student: PortalStudent;
  now: Date;
  view: RescheduleView;
  error: string | null;
  onAsk: () => void;
  onWithdraw: () => void;
}
