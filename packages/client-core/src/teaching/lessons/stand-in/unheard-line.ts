import type { UnheardAsk } from './stand-in.types';

/** A teacher concerned by a stand-in: in which role, by which name, and whether they can be told. */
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
    { role: holder, name: teacher.name, isReached: teacher.has_login !== false },
    { role: before, name, isReached: row.teacher_has_login },
  ];
}

const standInLine = (ask: UnheardAsk): string | null => {
  const { words, separator } = ask;
  const hearers = hearersOf(ask);
  const unheard = hearers.filter(({ isReached }) => !isReached).map(({ name }) => name);
  if (unheard.length === 0) return null;
  const heard = hearers.filter(({ isReached }) => isReached).map(({ role }) => words[role]);
  return [
    words.heard.replace('{who}', [words.family, ...heard].join(separator)),
    words.phone.replace('{names}', unheard.join(separator)),
  ].join(' ');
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
