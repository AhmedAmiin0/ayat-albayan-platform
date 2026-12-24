import type { TeacherCard, TeachersFor } from '@ab/schedule';
import type { TaughtChild } from './teacher-list.types';

/** A child on file is asked by its id; one who is only typed in, by the form's gender. */
export function teachersFor({ id, gender }: TaughtChild): TeachersFor {
  if (id) return { studentId: id };
  return gender ? { studentGender: gender } : {};
}

/** Only what the page knows: a child on file may come without its gender. */
export const isForGirl = (children: readonly TaughtChild[]): boolean =>
  children.some((child) => child.gender === 'female');

/**
 * Children booked together get one teacher, so only those who stand in every child's list. A
 * girl's list goes first: its cards say why the others are missing.
 */
export function teachersForAll<T extends TeacherCard & { id: string }>(
  lists: readonly (readonly T[])[],
): T[] {
  const base = lists.find((list) => list[0]?.girl_list) ?? lists[0] ?? [];
  return base.filter(({ id }) => lists.every((list) => list.some((card) => card.id === id)));
}
