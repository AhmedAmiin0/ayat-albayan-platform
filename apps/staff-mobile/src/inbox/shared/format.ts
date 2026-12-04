import type { ThreadView } from '@ab/shared';
import type { ClockCycle } from '@ab/time';
import { clockIn } from '@/core/lib/clock';
import { t } from '@ab/mobile-kit';

/** When the cached list was last fetched, in the viewer's `tz` (R-MOB-03). */
export function clockAt(epochMs: number, cycle: ClockCycle, tz: string): string {
  return clockIn(new Date(epochMs), tz, cycle);
}

const KIND_IDS = ['guardian_id', 'teacher_id', 'lead_id'] as const;
const KIND_WORD = {
  guardian_id: t.inbox.kind.guardian,
  teacher_id: t.inbox.kind.teacher,
  lead_id: t.inbox.kind.lead,
} as const satisfies Record<(typeof KIND_IDS)[number], string>;

/** Never shows the number itself; the first linked id in KIND_IDS order names the chat. */
export function kindLabel(thread: ThreadView | null | undefined): string {
  const kind = KIND_IDS.find((id) => thread?.[id]);
  return kind ? KIND_WORD[kind] : t.inbox.unknownNumber;
}
