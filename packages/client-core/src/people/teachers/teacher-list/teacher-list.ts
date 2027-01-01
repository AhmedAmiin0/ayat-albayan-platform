import type { Gender } from '@ab/catalog';
import type { TeacherCard } from '@ab/schedule';
import type { TeacherListKind } from './teacher-list.schemas';

// What a list of teachers for one student says (R-OPEN). The server decides who stands in it.

type Cards = readonly TeacherCard[] | undefined;

const madeAs = (cards: Cards): TeacherListKind => cards?.[0]?.girl_list ?? 'ordinary';

export function teacherListKind(cards: Cards, studentGender?: Gender | null): TeacherListKind {
  const isEmptyForGirl = cards?.length === 0 && studentGender === 'female';
  return isEmptyForGirl ? 'nobody' : madeAs(cards);
}

/** While only women teach girls a person chooses the man who goes on, never the app beforehand. */
export const mayPreselect = ({ gender, girl_list }: TeacherCard): boolean =>
  !(girl_list && gender === 'male');

/** The picked teacher, or nobody once another child's list has left them out. */
export const stillListed = (id: string, options: readonly { id: string }[] | undefined): string =>
  options?.every((option) => option.id !== id) ? '' : id;
