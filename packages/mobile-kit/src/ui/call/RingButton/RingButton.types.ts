import type { RingButtonView } from '@ab/client-core';

export interface RingButtonProps {
  /** The server's answer as a face (`ringButtonView` in client-core). */
  view: RingButtonView;
  /** Who is rung: the declined line names them, and so does the spoken name. */
  name: string;
  onPress: () => void;
  /** The ring is on its way to the server: busy, no second press. */
  pending: boolean;
}

export interface RingButtonWords {
  label: string;
  spoken: string;
  status: string | null;
  hint: string | null;
}
