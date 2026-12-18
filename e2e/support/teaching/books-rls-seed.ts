import type { Tx } from '../core/rls';
import { seedWordMarks, type WordMarksSeed } from './word-marks-seed';

// Seed of the lesson_books RLS spec (migrations 20261220000100, 20261220000130): the word marks
// seed's two teachers, family and lesson, plus one book of each kind the open rule tells apart.

const sha = (c: string) => c.repeat(64);

export interface BooksSeed extends WordMarksSeed {
  otherTeacherId: string;
  /** Title → id. */
  books: Record<string, string>;
}

interface BookInput {
  title: string;
  audience: 'all_teachers' | 'chosen' | 'owner';
  owner: string | null;
  status: 'ready' | 'processing';
  enabled: boolean;
  chosen: string[];
  /** Minutes before now: the newest book comes first in the room. */
  age: number;
}

type BookSpec = Partial<BookInput> & Pick<BookInput, 'title' | 'audience' | 'age'>;
const DEFAULTS = { owner: null, status: 'ready', enabled: true, chosen: [] } as const;

async function book(tx: Tx, spec: BookSpec): Promise<string> {
  const b: BookInput = { ...DEFAULTS, chosen: [], ...spec };
  const pages = b.status === 'ready' ? 3 : null;
  const [row] = await tx<{ id: string }[]>`insert into public.lesson_books
      (title, status, version, page_count, audience, owner_teacher_id, enabled, created_at)
    values (${b.title}, ${b.status}, ${sha('a')}, ${pages}, ${b.audience}, ${b.owner},
      ${b.enabled}, now() - make_interval(mins => ${b.age}))
    returning id`;
  if (!row) throw new Error('book not written');
  for (const teacher of b.chosen) {
    await tx`insert into public.lesson_book_teachers (book_id, teacher_id)
      values (${row.id}, ${teacher})`;
  }
  return row.id;
}

export async function seedBooks(tx: Tx): Promise<BooksSeed> {
  const s = await seedWordMarks(tx);
  const [o] = await tx<{ id: string }[]>`select id from public.teachers
    where profile_id = ${s.otherTeacher}`;
  if (!o) throw new Error('other teacher row missing');
  const inputs: BookSpec[] = [
    { title: 'للجميع', audience: 'all_teachers', age: 1 },
    { title: 'مختار لي', audience: 'chosen', chosen: [s.teacherId], age: 2 },
    { title: 'مختار لغيري', audience: 'chosen', chosen: [o.id], age: 3 },
    { title: 'كتابي', audience: 'owner', owner: s.teacherId, age: 4 },
    { title: 'كتاب غيري', audience: 'owner', owner: o.id, age: 5 },
    { title: 'موقوف', audience: 'all_teachers', enabled: false, age: 6 },
    { title: 'قيد التجهيز', audience: 'all_teachers', status: 'processing', age: 7 },
  ];
  const books: Record<string, string> = {};
  for (const input of inputs) books[input.title] = await book(tx, input);
  return { ...s, otherTeacherId: o.id, books };
}
