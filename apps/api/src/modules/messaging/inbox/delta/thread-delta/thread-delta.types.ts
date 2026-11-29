import type { ThreadDeltaWindow, ThreadDetailQuery } from '@ab/shared';
import type { ThreadMessageRow } from '@/modules/messaging/whatsapp';
import type { TeacherScope } from '@/modules/messaging/inbox/teacher-threads/teacher-scope';

/** GET /threads/:phone?after=: `after` = created_at of the newest row the client holds. */
export type ThreadDeltaQuery = Omit<Extract<ThreadDetailQuery, { mode: 'delta' }>, 'mode'> & {
  phone: string;
};

/** Who reads: the admin, a salesperson (redacted like her pages) or a teacher (own families). */
export type DeltaCaller =
  | { kind: 'admin' }
  | { kind: 'sales' }
  | { kind: 'teacher'; scope: TeacherScope };

export interface Arrived {
  window: ThreadDeltaWindow;
  stamped: boolean;
}

export interface StampInput {
  q: ThreadDeltaQuery;
  caller: DeltaCaller;
  now: Date;
}

export interface InboundSeen {
  inbound: readonly ThreadMessageRow[];
  news: boolean;
  unread: boolean;
}
