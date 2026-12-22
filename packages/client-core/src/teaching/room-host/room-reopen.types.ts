/** The ended screen's facts, all from the server: its reopen window and the Realtime card. */
export interface EndedFacts {
  /** The server's now is before the lesson's end (reopen_until). */
  running: boolean;
  /** A reopened card of this lesson arrived. */
  reopened: boolean;
  /** The viewer is the lesson's teacher or an admin (the app passed a reopen). */
  mayReopen: boolean;
}

/** The ended refusal's reopen window: null when the room may no longer reopen. */
export interface EndedInfo {
  reopenUntil: string | null;
}
