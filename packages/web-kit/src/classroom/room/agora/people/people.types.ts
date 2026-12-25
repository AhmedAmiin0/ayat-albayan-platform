import type { AgoraPerson } from '@ab/schedule';

export interface DirectoryOptions {
  /** The `people` route of this seat. */
  load: () => Promise<readonly AgoraPerson[]>;
  /** A new list is here. */
  changed: () => void;
  /** True when the error says that this seat is over: asking again is useless. */
  final: (error: unknown) => boolean;
}

/** Who holds each uid. Agora vouches for the uid; the names and roles are ours. */
export interface Directory {
  byUid: (uid: number) => AgoraPerson | undefined;
  /** The owner of a second client, which carries a screen or a board. */
  byScreen: (uid: number) => AgoraPerson | undefined;
  byIdentity: (identity: string) => AgoraPerson | undefined;
  /** Asks the api; resolves after that one try, whether it answered or not. */
  refresh: () => Promise<void>;
  /** The person at once when known, else after one refresh. */
  known: (uid: number) => Promise<AgoraPerson | undefined>;
  stop: () => void;
}

export interface OneAtATime {
  /** Resolves after a run that started, or had yet to ask, when this was called. */
  run: () => Promise<void>;
  /** The run now asks: a later caller needs another one. */
  asks: () => void;
}
