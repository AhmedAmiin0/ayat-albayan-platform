import type { StudentProfile } from '@ab/shared';
import { byPath } from '@ab/testing/mock-call';

export const LIST = '/students/teacher-options';
export const MAN = {
  id: '11111111-1111-4111-8111-111111111111',
  display_name_ar: 'عمر',
  gender: 'male',
};
export const WOMAN = {
  id: '22222222-2222-4222-8222-222222222222',
  display_name_ar: 'أبرار',
  gender: 'female',
};
export const forGirl = (card: object) => ({ ...card, girl_list: 'women_only' });
/** By the student's id the answer depends on who is on file; by a gender, on that gender. */
const LISTS: Record<string, object[]> = {
  [`${LIST}?studentGender=female`]: [forGirl(WOMAN)],
  [`${LIST}?studentGender=male`]: [MAN, WOMAN],
};

export const onFile = (over: Partial<StudentProfile>) =>
  ({
    id: 's1',
    name: 'سهيلة',
    program: 'quran',
    status: 'active',
    tz: 'Asia/Riyadh',
    ...over,
  }) as StudentProfile;

export const teacherLists = (byId: object[]) => byPath((path: string) => LISTS[path] ?? byId);
