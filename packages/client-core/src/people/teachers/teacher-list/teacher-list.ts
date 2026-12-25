import type { Gender } from '@ab/catalog';
import type { TeacherCard } from '@ab/schedule';
import type { TeacherCardTag, TeacherListKind } from './teacher-list.types';

// What a list of teachers for one student says (R-OPEN). The server decides who stands in it.

type Cards = readonly TeacherCard[] | undefined;

const madeAs = (cards: Cards): TeacherListKind => cards?.[0]?.girl_list ?? 'ordinary';

export function teacherListKind(cards: Cards, studentGender?: Gender | null): TeacherListKind {
  const isEmptyForGirl = cards?.length === 0 && studentGender === 'female';
  return isEmptyForGirl ? 'nobody' : madeAs(cards);
}

const GENDER_TAG = { female: 'woman', male: 'man' } as const satisfies Record<
  Gender,
  TeacherCardTag
>;

export function cardTag({ gender, girl_list, current_man }: TeacherCard): TeacherCardTag | null {
  if (current_man) return 'hers';
  return gender && girl_list === 'women_first' ? GENDER_TAG[gender] : null;
}

/** For a girl a person chooses the man, never the app beforehand. */
export const mayPreselect = ({ gender, girl_list }: TeacherCard): boolean =>
  !(girl_list && gender === 'male');
