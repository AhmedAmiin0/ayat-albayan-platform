export interface HeldCalls {
  /** A call that stays on its way until the test settles it. */
  hold: () => Promise<unknown>;
  waiting: () => number;
  answer: (value: unknown) => void;
  refuse: (error: Error) => void;
}
