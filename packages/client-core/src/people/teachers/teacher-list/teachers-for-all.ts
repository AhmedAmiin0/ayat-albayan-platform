import type { TeacherCard, TeachersFor } from '@ab/schedule';
import type { TaughtChild, TeacherListAnswer } from './teacher-list.types';

/** A child on file is asked by its id; one who is only typed in, by the form's gender. */
export function teachersFor({ id, gender, named }: TaughtChild): TeachersFor {
  if (id) return { studentId: id, ...(named ? { studentGender: named } : {}) };
  return gender ? { studentGender: gender } : {};
}

/**
 * Whose list to ask for beside an empty one: it does not say whether the girls' rule is on, and
 * only that rule leaves teachers out, so teachers for anybody but none for this child say so.
 * Where a woman was wished for, an empty list needs no second question: no woman is there.
 */
export const askedOnceMore = ({
  data,
  asked,
}: Pick<TeacherListAnswer, 'data' | 'asked'>): readonly TaughtChild[] =>
  data?.length === 0 && asked !== 'female' ? [{}] : [];

/** Nobody can be chosen, told only once `askedOnceMore` is answered: the reason hangs on it. */
export const isListEmpty = (
  listed: readonly unknown[] | undefined,
  forAnybody: readonly unknown[] | undefined,
): boolean => listed?.length === 0 && forAnybody !== undefined;

/** The rule left every teacher out. `forAnybody`: the answer to `askedOnceMore`. */
export const isLeftOut = (forAnybody: readonly unknown[] = []): boolean => forAnybody.length > 0;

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
