import type { Gender } from '@ab/catalog';
import type { GirlList, TeacherCard } from '@ab/schedule';

/** The line above a list of teachers; `nobody`: asked for a girl, and no woman is there. */
export type TeacherListKind = GirlList | 'nobody' | 'ordinary';

/** The word on a card: a key of the texts `genderRule`. */
export type TeacherCardTag = 'hers' | 'woman' | 'man';

/** The texts `genderRule` of the signed-in person's language. */
export type TeacherListWords = Readonly<
  Record<'listNote' | 'nobody' | 'hersNote' | 'hersStays' | TeacherCardTag, string>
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

/** Who will be taught: `id` of a child on file; '' or null = the gender is not known yet. */
export interface TaughtChild {
  id?: string | undefined;
  gender?: Gender | '' | null | undefined;
}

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
  isPending: boolean;
  /** One of the children is known to be a girl. */
  isGirl: boolean;
  /** The gender wished for a teacher. */
  asked?: Gender | null | undefined;
  words: TeacherListWords;
}
