import { currentServerNow } from '@ab/client-core';
import type { LessonStatus } from '@ab/catalog';
import { allowedLessonEvents, type LessonView } from '@ab/schedule';

const iso = (min: number) => new Date(currentServerNow().getTime() + min * 60_000).toISOString();
export const ID = {
  open: '00000000-0000-4000-8000-000000000001',
  later: '00000000-0000-4000-8000-000000000002',
  x: '00000000-0000-4000-8000-000000000003',
};
export const lesson = (
  id: string,
  start: number,
  status: LessonStatus = 'confirmed',
): LessonView => ({
  id,
  rule_id: null,
  status,
  starts_at: iso(start),
  ends_at: iso(start + 45),
  meeting_link: null,
  cancel_reason: null,
  override_reason: null,
  confirmed_at: null,
  rescheduled_from_id: null,
  teacher: {
    id: '00000000-0000-4000-8000-0000000000a1',
    display_name_ar: 'أبرار',
    tz: 'Asia/Riyadh',
  },
  students: [
    {
      id: '00000000-0000-4000-8000-0000000000b1',
      code: 'AB-0001',
      name: 'سهيلة',
      tz: 'Asia/Riyadh',
      attendance: null,
      chargeable: true,
      seq: null,
    },
  ],
  allowed_events: allowedLessonEvents(status),
  conflicts: [],
  pending_proposal: null,
});
