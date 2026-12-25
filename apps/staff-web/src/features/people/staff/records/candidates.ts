import type { StaffCandidate } from '@ab/shared';
import { t } from '@ab/web-kit';

/** One candidate: a teacher with a login is one person, so either id names them. */
export const candidateKey = ({ teacher_id, profile_id }: Links): string =>
  teacher_id ?? profile_id ?? '';

type Links = Pick<StaffCandidate, 'teacher_id' | 'profile_id'>;

const sameId = (one: string | null, other: string | null): boolean => one !== null && one === other;

/**
 * Somebody chosen, as the list has them now. One id in common is enough: a login may have become a
 * teacher's since the list was read. When it was taken off a teacher instead, both of them stand
 * there and the teacher is whom the choice named.
 */
export const samePersonIn = (people: readonly StaffCandidate[], who: Links) =>
  people.find((one) => sameId(one.teacher_id, who.teacher_id)) ??
  people.find((one) => sameId(one.profile_id, who.profile_id));

const E = t.hr.existing;

/** What they are, and whether they left or cannot sign in any more. */
export const roleText = ({ role, active }: Pick<StaffCandidate, 'role' | 'active'>): string =>
  [t.activity.roles[role], ...(active ? [] : [E.inactive])].join(' · ');

const spaced = (parts: readonly string[]): string => parts.filter((part) => part !== '').join(' ');

interface Choice {
  person: StaffCandidate;
  /** What tells them apart from another who reads the same; '' for everybody else. */
  mark: string;
}
interface Place {
  n: number;
  total: number;
}
type MarkOf = (person: StaffCandidate, place: Place) => string;

/** The end of a number, by which people of one name are told apart. */
export const numberEnds = (digits: string): string => E.numberEnds.replace('{digits}', digits);

/** The end of their number; undefined is an answer that says nothing of one. */
const numberMark: MarkOf = ({ phone_tail }) => {
  if (phone_tail === undefined) return '';
  return `· ${phone_tail === null ? E.noNumber : numberEnds(phone_tail)}`;
};
const placeMark: MarkOf = (_person, { n, total }) =>
  `· ${E.oneOf.replace('{n}', String(n)).replace('{total}', String(total))}`;

/** A screen shows many spaces as one, so names that differ only there read the same. */
const readsAs = ({ person, mark }: Choice): string =>
  spaced([person.name.trim(), roleText(person), mark]).replace(/\s+/g, ' ');

/** One more mark for each of those that read the same. */
function toldApart(choices: readonly Choice[], markOf: MarkOf): Choice[] {
  const alike = new Map<string, Choice[]>();
  for (const one of choices) {
    const words = readsAs(one);
    alike.set(words, [...(alike.get(words) ?? []), one]);
  }
  return choices.map((one) => {
    const twins = alike.get(readsAs(one)) ?? [one];
    const place = { n: twins.indexOf(one) + 1, total: twins.length };
    const more = twins.length > 1 ? markOf(one.person, place) : '';
    return { ...one, mark: spaced([one.mark, more]) };
  });
}

/** The people as choices no two of which read the same: by their numbers, else by their place. */
export const choicesOf = (people: readonly StaffCandidate[]): Choice[] =>
  [numberMark, placeMark].reduce(
    toldApart,
    people.map((person): Choice => ({ person, mark: '' })),
  );

/** A role with what tells this one apart. */
export const withMark = (words: string, { mark }: Pick<Choice, 'mark'>): string =>
  spaced([words, mark]);

/** The whole of a choice in one line, which no other one of the list has. */
export const choiceText = ({ person, mark }: Choice): string =>
  withMark(`${person.name} (${roleText(person)})`, { mark });

/** What tells the chosen one apart, for whoever sees a long line cut off; none for the others. */
export function choiceHint(people: readonly StaffCandidate[], chosen: StaffCandidate | null) {
  const choice = choicesOf(people).find(({ person, mark }) => person === chosen && mark !== '');
  return choice && withMark(roleText(choice.person), choice);
}

/** Everybody who can be chosen, under the words for somebody without an account. */
export const whoOptions = (people: readonly StaffCandidate[], nobody: string) => [
  { value: '', label: nobody },
  ...choicesOf(people).map((choice) => ({
    value: candidateKey(choice.person),
    label: choiceText(choice),
  })),
];

/** Tied to an account that has no number, a file keeps none. */
export const losesNumber = (account: StaffCandidate | undefined, phone: string | null): boolean =>
  phone !== null && account?.phone_tail === null;
