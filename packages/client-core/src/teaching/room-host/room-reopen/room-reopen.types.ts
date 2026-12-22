/** The ended screen's facts, all from the server: its reopen window and the Realtime card. */
export interface EndedFacts {
  /** The server's now is before the lesson's end (reopen_until). */
  running: boolean;
  /** A reopened card of this lesson arrived. */
  reopened: boolean;
  /** The viewer is the lesson's teacher or an admin (the app passed a reopen). */
  mayReopen: boolean;
}

/** The words the ended screen reads: roomReopen of ar.json / en.json, and the plain end's line. */
export interface EndedWords {
  teacherBody: string;
  reopen: string;
  familyBody: string;
  retry: string;
  reopened: string;
  rejoin: string;
  endedBody: string;
}

/** The ended refusal's reopen window: null when the room may no longer reopen. */
export interface EndedInfo {
  reopenUntil: string | null;
  /** The server named this joiner as one who may reopen (the lesson's teacher or an admin). */
  mayReopen: boolean;
}
