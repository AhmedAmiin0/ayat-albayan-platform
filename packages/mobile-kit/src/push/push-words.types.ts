/** What an app tells its own readers of its notifications: no app may speak for the other. */
export interface PushWords {
  /** Why it asks, before the system's own question. */
  rationale: string;
  /** The Android channel's name, which the phone's settings show. */
  channel: string;
}
