import type { StaffListQuery, StaffPage, StaffPerson, StaffRow } from '@ab/shared';
import { t } from '@ab/web-kit';
import { jobText } from '@/features/people/staff/api';

/** The value of «nobody»: no id is an empty text. */
export const NOBODY = '';
const SHOWN = 6;

interface Option {
  value: string;
  label: string;
  detail?: string | undefined;
}

/** What one search shows: nothing is found while the page is still on its way. */
interface Found {
  page: StaffPage | undefined;
  exceptId?: string | undefined;
  q: string;
  value: StaffPerson | null;
}

/** An empty search asks for everybody. */
export const askOf = (q: string): StaffListQuery => (q === '' ? {} : { q });

const optionOf = (row: StaffRow): Option => ({
  value: row.id,
  label: row.name,
  detail: jobText(row) || undefined,
});

const rowsOf = ({ page, exceptId }: Found): StaffRow[] =>
  page?.items.filter(({ id }) => id !== exceptId) ?? [];

/** «Nobody», then the one chosen when the search leaves them out, then the first few found. */
export function pickerOptions(found: Found): Option[] {
  const { value } = found;
  const first = rowsOf(found).slice(0, SHOWN);
  const kept = value !== null && !first.some(({ id }) => id === value.id) ? [value] : [];
  return [
    { value: NOBODY, label: t.hr.picker.none },
    ...kept.map(({ id, name }) => ({ value: id, label: name })),
    ...first.map(optionOf),
  ];
}

/** Whom a pressed choice stands for: a person that is on the screen, else nobody. */
export function personOf(id: string, { page, value }: Found): StaffPerson | null {
  const person = [value, ...(page?.items ?? [])].find((one) => one?.id === id);
  return person ? { id, name: person.name, avatar_url: person.avatar_url } : null;
}

const NOTES = [
  { fits: (found: number, q: string) => found === 0 && q === '', text: t.hr.picker.empty },
  { fits: (found: number) => found === 0, text: t.hr.picker.nobody },
  { fits: (found: number) => found > SHOWN, text: t.hr.picker.more },
];

/** The line under the choices: nobody to choose from, or more than can be shown. */
export const pickerNote = (found: Found): string | undefined =>
  found.page && NOTES.find(({ fits }) => fits(rowsOf(found).length, found.q))?.text;
