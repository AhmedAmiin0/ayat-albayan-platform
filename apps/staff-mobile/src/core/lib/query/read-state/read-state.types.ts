/** Why a screen has nothing to show yet. `off`: its part is switched off; `missing`: a 404. */
export type ReadState = 'off' | 'loading' | 'failed' | 'missing';

/** What of a query tells the state. */
export interface ReadLook {
  data: unknown;
  error: unknown;
  /** Held back while the phone is offline: no error ever comes. */
  isPaused: boolean;
}
