import type { TeacherCard, TeachersFor } from '@ab/schedule';
import type { TaughtChild } from './teacher-list.types';

/** A child on file is asked by its id; one who is only typed in, by the form's gender. */
export function teachersFor({ id, gender }: TaughtChild): TeachersFor {
  if (id) return { studentId: id };
  return gender ? { studentGender: gender } : {};
}

const isKnownGirl = (children: readonly TaughtChild[]): boolean =>
  children.some((child) => child.gender === 'female');

/**
 * Whose list to ask for beside an empty one: a child on file may come without its gender, and only
 * the girls' rule leaves teachers out, so teachers for anybody but none for this child say a girl.
 */
export const askedOnceMore = (
  children: readonly TaughtChild[],
  listed: readonly unknown[] | undefined,
): readonly TaughtChild[] => (listed?.length === 0 && !isKnownGirl(children) ? [{}] : []);

/** Nobody can be chosen, told only once `askedOnceMore` is answered: the reason hangs on it. */
export const isListEmpty = (
  listed: readonly unknown[] | undefined,
  forAnybody: { isPending: boolean },
): boolean => listed?.length === 0 && !forAnybody.isPending;

/** `forAnybody`: the answer to `askedOnceMore`. */
export const isForGirl = (
  children: readonly TaughtChild[],
  forAnybody: readonly unknown[] = [],
): boolean => isKnownGirl(children) || forAnybody.length > 0;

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
