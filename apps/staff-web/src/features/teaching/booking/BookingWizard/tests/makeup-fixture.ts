import type { MakeupCandidate } from '@/features/teaching/booking/draft/contract';
import { ABRAR, SLOT, STUDENT_ID } from '@/features/teaching/booking/wizard-fixture';

export const MISSED: MakeupCandidate = {
  lesson_id: '5a2d9c1e-0000-4000-8000-000000000001',
  starts_at: '2026-09-27T14:00:00.000Z',
  status: 'no_show',
  duration_min: 45,
  teacher: { id: ABRAR.id, display_name_ar: 'أبرار' },
};
export const PHOTO = {
  message_id: 'a1111111-1111-4111-8111-111111111111',
  created_at: '2026-10-02T10:00:00.000Z',
  mime: 'image/jpeg',
  caption: null,
  expired: false,
};
export const RESULT = {
  rule_id: 'e7777777-7777-4777-8777-777777777771',
  student_ids: [STUDENT_ID],
  guardian_ids: ['e7777777-7777-4777-8777-777777777772'],
  lessons: [{ id: 'e7777777-7777-4777-8777-777777777773', starts_at: SLOT, ends_at: SLOT }],
  message_ids: ['e7777777-7777-4777-8777-777777777774'],
  invoice_id: 'e7777777-7777-4777-8777-777777777775',
};
