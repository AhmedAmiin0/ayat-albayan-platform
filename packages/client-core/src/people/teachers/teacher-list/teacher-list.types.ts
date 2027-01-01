import type { Gender } from '@ab/catalog';
import type { GirlList, TeacherCard } from '@ab/schedule';
import type { studentRoutes } from '@ab/shared';
import type { RouteQueryOptions } from '../../../core/query';

/** The texts `genderRule` of the signed-in person's language. */
export type TeacherListWords = Readonly<
  Record<'listNote' | 'nobody' | 'hersNote' | 'hersStays' | 'hers', string>
>;

export interface TaggedName {
  name: string;
  card: TeacherCard;
  words: TeacherListWords;
}

export interface EmptyChoice {
  words: TeacherListWords;
  /** The page's own word for a student without a teacher. */
  none: string;
}

export interface OthersNote extends EmptyChoice {
  /** The server's word on how her teachers are listed, said also with nobody in the list. */
  made?: GirlList | null | undefined;
}

/** Who will be taught: `id` of a child on file; '' or null = the gender is not known yet. */
export interface TaughtChild {
  id?: string | undefined;
  gender?: Gender | '' | null | undefined;
  /** The gender a form is giving a file that names none. */
  named?: Gender | undefined;
}

/** `staleTime` only for the plain list: a child's own goes by the page's default. */
export type TeachersForQuery = RouteQueryOptions<(typeof studentRoutes)['teacherOptions']> & {
  staleTime?: number;
};

/** What a page of teacher cards shows above them. */
export interface TeacherListHead {
  /** The choice of the teacher's gender makes sense. */
  showsGender: boolean;
  /** Only women are listed, and why. */
  note: string | undefined;
  /** An empty list with no woman free. */
  nobody: string | undefined;
}

export type ListedCard = TeacherCard & { id: string };

/** What the pages need of one child's request, or of all the children's together. */
export interface TeacherLists<T extends ListedCard> {
  data: T[] | undefined;
  isPending: boolean;
  isError: boolean;
  refetch: () => void;
}

export interface TeacherListAnswer {
  /** The API's answer; absent while it loads and after a failure. */
  data: readonly TeacherCard[] | undefined;
  /** The list is empty because only women teach girls. */
  isLeftOut: boolean;
  /** The gender wished for a teacher. */
  asked?: Gender | null | undefined;
  words: TeacherListWords;
}

export interface StepTeachers<T extends ListedCard> {
  /** The teachers who may teach all the children of the booking. */
  teachers: TeacherLists<T>;
  /** The answer to `askedOnceMore`. */
  forAnybody: TeacherLists<T>;
  asked: Gender | null | undefined;
  words: TeacherListWords;
  /** The page's own word for an empty list. */
  none: string;
}

export interface StepTeacherList<T extends ListedCard>
  extends TeacherLists<T>, Omit<TeacherListHead, 'nobody'> {
  /** Why nobody can be chosen. */
  empty: string | undefined;
}
