import type { CrmNamed } from '@ab/shared';

/** A reopen moved to the notifications number (module mode: its default number too). */
export interface MovedReopen {
  line: 'notifications';
  number_id?: string;
}

export interface ReopenAsk {
  phone: string;
  /** The reopen template, read under the name every driver sends it as. */
  template: CrmNamed;
  /** Written by a teacher: a pinned number keeps the chat line (docs/71 Part 2). */
  teacher: boolean;
}
