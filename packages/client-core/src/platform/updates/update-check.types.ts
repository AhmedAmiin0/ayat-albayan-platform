/** `ready`: a newer update is downloaded and waits for a restart. */
export type UpdateFetch = 'ready' | 'none';

/** Where an update comes from: the app's updates port (mobile-kit), faked in tests. */
export interface UpdateSource {
  /** Looks for a newer update and downloads it; rejects when the network or the server fails. */
  fetchIfAvailable(): Promise<UpdateFetch>;
}

export interface UpdateCheckerOptions {
  source: UpdateSource;
  /** Milliseconds, a UI timer only: it spaces the checks, no business rule reads it. */
  now: () => number;
}

export interface UpdateChecker {
  /** The app became active. True once an update is downloaded and ready to apply. */
  onActive(): Promise<boolean>;
}

export interface DueInput {
  lastAt: number | null;
  now: number;
}
