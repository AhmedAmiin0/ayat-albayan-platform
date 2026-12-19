import type { RingButtonView } from '@ab/client-core';

export interface StudentRingProps {
  lessonId: string;
  student: { id: string; name: string };
  /** A group lesson names each student over their ring. */
  named: boolean;
}

export interface StudentRingView {
  view: RingButtonView;
  refusal: string | null;
  busy: boolean;
  ring: () => void;
}
