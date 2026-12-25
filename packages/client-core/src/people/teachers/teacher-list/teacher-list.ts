import { type Gender, genderSchema } from '@ab/catalog';
import type { TeacherCard } from '@ab/schedule';
import { z } from 'zod';
import {
  type TeacherCardTag,
  teacherCardTagSchema,
  type TeacherListKind,
} from './teacher-list.schemas';

// What a list of teachers for one student says (R-OPEN). The server decides who stands in it.

type Cards = readonly TeacherCard[] | undefined;

const madeAs = (cards: Cards): TeacherListKind => cards?.[0]?.girl_list ?? 'ordinary';

export function teacherListKind(cards: Cards, studentGender?: Gender | null): TeacherListKind {
  const isEmptyForGirl = cards?.length === 0 && studentGender === 'female';
  return isEmptyForGirl ? 'nobody' : madeAs(cards);
}

const GENDER_TAG = z
  .record(genderSchema, teacherCardTagSchema)
  .readonly()
  .decode({ female: 'woman', male: 'man' });

export function cardTag({ gender, girl_list, current_man }: TeacherCard): TeacherCardTag | null {
  if (current_man) return 'hers';
  return gender && girl_list === 'women_first' ? GENDER_TAG[gender] : null;
}

/** For a girl a person chooses the man, never the app beforehand. */
export const mayPreselect = ({ gender, girl_list }: TeacherCard): boolean =>
  !(girl_list && gender === 'male');

/** The picked teacher, or nobody once another child's list has left them out. */
export const stillListed = (id: string, options: readonly { id: string }[] | undefined): string =>
  options?.every((option) => option.id !== id) ? '' : id;
