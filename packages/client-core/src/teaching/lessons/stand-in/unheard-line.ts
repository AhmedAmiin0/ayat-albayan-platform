import type { UnheardAsk } from './stand-in.types';

/** A teacher concerned by a stand-in, and whether they can be told. */
interface Hearer {
  role: 'stand_in' | 'on_leave' | 'regular' | 'before';
  name: string;
  isReached: boolean;
}

function hearersOf({ row, teacher }: UnheardAsk): Hearer[] {
  const [holder, before] = teacher.is_regular
    ? (['regular', 'before'] as const)
    : (['stand_in', 'on_leave'] as const);
  const { display_name_ar: name } = row.lesson.teacher;
  return [
    { role: holder, name: teacher.name, isReached: teacher.has_login ?? true },
    { role: before, name, isReached: row.teacher_has_login },
  ];
}

/** Chosen by name from a list that does not say who has an account. */
const unknownLine = ({ teacher, words }: UnheardAsk): string[] =>
  teacher.has_login === undefined ? [words.unknown.replace('{name}', teacher.name)] : [];

const standInLine = (ask: UnheardAsk): string | null => {
  const { words, separator } = ask;
  const hearers = hearersOf(ask);
  const unheard = hearers.filter(({ isReached }) => !isReached).map(({ name }) => name);
  const heard = hearers.filter(({ isReached }) => isReached).map(({ role }) => words[role]);
  const phone = [
    ...(unheard.length > 0 ? [words.phone.replace('{names}', unheard.join(separator))] : []),
    ...unknownLine(ask),
  ];
  if (phone.length === 0) return null;
  const told = words.heard.replace('{who}', [words.family, ...heard].join(separator));
  return [told, ...phone].join(' ');
};

const keepLine = ({ row, words }: UnheardAsk): string | null => {
  const names = row.lesson.teacher.display_name_ar;
  return row.teacher_has_login ? null : `${words.keep} ${words.phone.replace('{names}', names)}`;
};

/**
 * What the office reads under a stand-in or «as usual» when a teacher it concerns has no account:
 * only the app tells them, so the office phones (docs/83-hr.md §5.7). Null: everybody is told.
 */
export function unheardLine(ask: UnheardAsk): string | null {
  if (ask.choice === 'stand_in') return standInLine(ask);
  return ask.choice === 'keep' ? keepLine(ask) : null;
}
