import type { RingButtonView } from '@ab/client-core';

export interface RingButtonProps {
  /** The face `ringButtonView` drew from the server's state. */
  view: RingButtonView;
  /** The callee: the student, or the teacher; named in «declined» and the accessible name. */
  name: string;
  /** The API's refusal of the last press, in words; null without one. */
  refusal: string | null;
  /** A press on its way. */
  busy?: boolean | undefined;
  onRing: () => void;
}

export interface RingButtonFace {
  label: string;
  named: string;
  status: string | null;
  hint: string | null;
  disabled: boolean;
}
