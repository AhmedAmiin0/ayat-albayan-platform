import type { WorkItem } from '@/common/jobs/work/work.schemas';

type FakeState = 'open' | 'done' | 'failed' | 'stopped';

/** A row of work_items in memory; times are ms. Held = a token and a due time still to come. */
export interface FakeRow extends Omit<WorkItem, 'token' | 'first_due_at'> {
  subject: string;
  key: string;
  state: FakeState;
  token: string | null;
  dueAt: number;
  firstDueAt: number;
  usefulUntil: number;
}
