import type { Gender } from '@ab/catalog';
import type { TeacherCard } from '@ab/schedule';
import { cardTag, teacherListKind } from './teacher-list';
import type {
  EmptyChoice,
  TaggedName,
  TeacherListKind,
  TeacherListWords,
} from './teacher-list.types';

const NOTE_OF = {
  women_only: 'listNote',
  nobody: 'nobody',
  women_first: null,
  ordinary: null,
} as const satisfies Record<TeacherListKind, keyof TeacherListWords | null>;

/** The line above the cards; absent where there is nothing to explain. */
export function teacherListNote(
  kind: TeacherListKind,
  words: TeacherListWords,
): string | undefined {
  const key = NOTE_OF[kind];
  return key === null ? undefined : words[key];
}

/** A plain select has no cards: the tag stands behind the name. */
export function teacherWithTag({ name, card, words }: TaggedName): string {
  const tag = cardTag(card);
  return tag === null ? name : `${name} · ${words[tag]}`;
}

const hasHerMan = (cards: readonly TeacherCard[] | undefined): boolean =>
  cards?.some((card) => card.current_man) === true;

/** The first line of a select where picking nobody changes nothing: her man goes on with her. */
export const nobodyPicked = (
  cards: readonly TeacherCard[] | undefined,
  { words, none }: EmptyChoice,
): string => (hasHerMan(cards) ? words.hersStays : none);

/** A plain select's line: the note, and what holds for the man who teaches her today. */
export function teacherFieldHint(
  cards: readonly TeacherCard[] | undefined,
  words: TeacherListWords,
  studentGender?: Gender | null,
): string | undefined {
  const note = teacherListNote(teacherListKind(cards, studentGender), words);
  const hers = hasHerMan(cards) ? words.hersNote : undefined;
  return [note, hers].filter(Boolean).join(' ') || undefined;
}
