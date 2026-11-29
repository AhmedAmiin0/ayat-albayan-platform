import { ABRAR, SLOT, STUDENT_ID } from '@/features/teaching/booking/wizard-fixture';
import { UPCOMING_ID } from '@/features/teaching/booking/trial-date/trial-fixture';

export const STUDENT = { id: STUDENT_ID, name: 'سهيلة', code: 'AB-0183' };
export const DONE = {
  lesson_id: '8e3f0a4d-5f6a-4b7c-8d9e-0f1a2b3c4d5e',
  starts_at: SLOT,
  ends_at: SLOT,
  teacher_id: ABRAR.id,
  moved_from_id: UPCOMING_ID,
};
