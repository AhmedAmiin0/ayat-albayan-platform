import type { RoomCandidate } from '@/modules/messaging/reminders/plan/reminders.links';
import type { QueuedMessage } from '@/modules/messaging/reminders/queued-row';

/** What one tick would send. */
export interface Planned {
  rows: readonly QueuedMessage[];
  candidates: readonly RoomCandidate[];
}

/** A family reminder that went out. */
export interface ToldRow {
  lesson_id: string | null;
  guardian_id: string | null;
  dedup_key: string | null;
  template_key: string | null;
  template_params: unknown;
}
