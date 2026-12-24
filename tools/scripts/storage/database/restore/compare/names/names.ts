import type { Subject } from './names.types.ts';

const PART_OF_A_NAME = /[\p{L}\p{N}_$]/u;

/** Is `name` a whole name wherever `text` holds it? */
function holds(text: string, name: string): boolean {
  let at = text.indexOf(name);
  while (at !== -1) {
    const around = text.charAt(at - 1) + text.charAt(at + name.length);
    if (!PART_OF_A_NAME.test(around)) return true;
    at = text.indexOf(name, at + 1);
  }
  return false;
}

/** The migration files are public already, so a name that stands in one may be shown. */
export const publicNames =
  (migrations: readonly string[]) =>
  (name: string): boolean =>
    name !== '' && migrations.some((text) => holds(text, name));

/** What a difference is about, as the public log may say it. */
export function placeOf(subject: Subject, isPublic: (name: string) => boolean): string {
  const { what, names, table, shown } = subject;
  if (names.every(isPublic)) return shown;
  const known = table?.split('.').every(isPublic) ? ` on ${table}` : '';
  const place = names[0] === 'auth' ? `${known} in the schema auth` : known;
  return `${what}${place}, an object that stands in no migration file`;
}
