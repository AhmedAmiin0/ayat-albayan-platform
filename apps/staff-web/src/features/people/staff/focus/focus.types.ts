interface Attempts {
  isSubmitting: boolean;
  submissionAttempts: number;
}

/** The part of a form's store that says how sending goes. */
export interface AttemptStore {
  get: () => Attempts;
  subscribe: (listener: (state: Attempts) => void) => { unsubscribe: () => void };
}
