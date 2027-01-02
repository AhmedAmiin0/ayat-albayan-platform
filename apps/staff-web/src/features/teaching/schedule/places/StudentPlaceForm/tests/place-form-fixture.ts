import type { PlacePreview } from '@ab/schedule';
import { guidOf, JOUD, lesson, SUHAILA } from '@/features/teaching/schedule/lesson/lesson-fixture';

export const LAYAN = 'ليان';
export const held = { lessons_left: 7, lessons_total: 8, starts_on: '2026-10-20' };
export const PREVIEW: PlacePreview = {
  ...{ remaining: 4, owner: false, family_told: true },
  package: { ...held, early: false, booked: { one: 7, remaining: 3 } },
  has_files: { one: false, remaining: true },
};
/** A row of the student search. */
export const foundRow = (id: string, name: string) => ({
  ...{ id: guidOf(id), name, code: 'AB-0199', status: 'active', program: 'quran' },
  ...{ tz: 'Asia/Riyadh', created_at: '2026-01-01T00:00:00Z', teacher_name: null },
  ...{ guardian_name: 'أم ليان', guardian_phone: '+966500090099' },
});
/** A lesson two students are on. */
export const TWO = lesson({
  id: guidOf('l-1'),
  students: [
    { ...SUHAILA, id: guidOf('s-1') },
    { ...JOUD, id: guidOf('s-2') },
  ],
});
