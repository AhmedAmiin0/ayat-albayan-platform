import type { StudentListPageView } from '@ab/shared';

/** The part of a page of GET /students that speaks of the girls. */
export type GirlsAnswer = Pick<StudentListPageView, 'girls_with_man'> | undefined;

/** The texts `genderRule` of the signed-in person's language, as the students' page needs them. */
export type GirlsWords = Readonly<Record<'withMan' | 'hersNow', string>>;

export interface GirlsLineView {
  isFilterOn: boolean;
  words: GirlsWords;
}
