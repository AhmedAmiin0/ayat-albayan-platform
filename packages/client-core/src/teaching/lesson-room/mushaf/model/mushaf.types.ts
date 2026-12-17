import type { JoinRole } from '@ab/schedule';
import type { AyahKey, MarkKind, WordKey } from '@ab/shared';
import type { MushafMessage } from '@ab/shared/mushaf';

/** Who sent a message: the LiveKit identity and the role from the token, never the payload. */
export interface MushafSender {
  identity: string;
  role: JoinRole | null;
}

export interface MushafInput {
  msg: MushafMessage;
  from: MushafSender;
}

/** Where one participant points; `lead` is set when a leader sent it (shown as the teacher's). */
export interface MushafPointer {
  w: WordKey;
  lead: boolean;
}

/** This viewer's own page while they turn pages alone (never sent). */
export interface MushafLocal {
  browsing: boolean;
  browsePage: number;
}

export interface MushafLastMark {
  w: WordKey;
  k: MarkKind;
}

export interface MushafState {
  open: boolean;
  /** The leader's page. */
  page: number;
  /** The leader's «students always follow my page». */
  follow: boolean;
  /** The leader lets students point and shade. */
  studentPerm: boolean;
  marks: Readonly<Record<WordKey, MarkKind>>;
  shades: Readonly<Record<AyahKey, true>>;
  pointers: Readonly<Record<string, MushafPointer>>;
  /** The latest mark a leader set (the guardian's status line); only a newer mark replaces it. */
  lastMark: MushafLastMark | null;
  local: MushafLocal;
}

export type PointedBy = 'teacher' | 'me' | 'other';

/** What one word shows; every field is a primitive so a word re-renders only when it changes. */
export interface MushafWordView {
  mark: MarkKind | null;
  shaded: boolean;
  pointer: PointedBy | null;
}

/** One row of the lesson's marks list, in mushaf order. */
export interface MarkedWord {
  word: WordKey;
  kind: MarkKind;
  ayah: AyahKey;
}
