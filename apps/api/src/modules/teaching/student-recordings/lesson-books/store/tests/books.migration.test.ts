import { BOOK_MAX_BYTES_CEILING } from '@ab/shared';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MIGRATIONS_DIR } from '@/common/db/repo-paths.test-util';

// The book migrations read as text (no database in unit tests): who may open a book, who reads
// the rows, and the render queue and event of 20261220000130. The RLS spec runs them for real
// (e2e/tests/teaching/books-rls.sql.spec.ts).
const strip = (s: string) =>
  s
    .split('\n')
    .filter((l) => !l.trim().startsWith('--'))
    .join('\n');
const read = (file: string) => strip(readFileSync(join(MIGRATIONS_DIR, file), 'utf8'));
const books = read('20261220000100_lesson_books.sql');
const render = read('20261220000130_lesson_book_render.sql');
const fifty = read('20261229000300_lesson_books_50mb.sql');

describe('migration 20261220000100: lesson books', () => {
  it('opens a book that is ready and enabled, to every teacher, the chosen ones or its owner', () => {
    const rule = /function public\.may_open_book[\s\S]*?\$\$([\s\S]*?)\$\$/u.exec(books)?.[1];
    expect(rule).toContain("b.status = 'ready' and b.enabled");
    expect(rule).toContain("b.audience = 'all_teachers'");
    expect(rule).toContain("b.audience = 'owner' and b.owner_teacher_id = p_teacher");
    expect(rule).toContain('t.teacher_id = p_teacher');
  });

  it('clients only read: no insert, update or delete grant or policy', () => {
    expect(books).toContain('revoke all on public.lesson_books from anon, authenticated;');
    expect(books).toContain('grant select on public.lesson_books to authenticated;');
    expect(books).not.toMatch(/for (insert|update|delete|all) to authenticated/u);
  });

  it('only a teacher reads the open books: a guardian never sees an all-teachers book', () => {
    const policy = /create policy lesson_books_teacher_read[\s\S]*?;/u.exec(books)?.[0];
    expect(policy).toContain('(select public.my_teacher_id()) is not null and');
  });

  it('the bucket was created private and capped at 15 MiB', () => {
    expect(books).toMatch(/\('lesson-books', 'lesson-books', false, 15728640/u);
  });
});

describe('migration 20261229000300: lesson books up to 50 MiB', () => {
  it('raises the bucket to the ceiling, only where it still has the old cap', () => {
    expect(fifty).toContain('set file_size_limit = 52428800');
    expect(fifty).toContain("where id = 'lesson-books' and file_size_limit = 15728640;");
    expect(52428800).toBe(BOOK_MAX_BYTES_CEILING);
  });

  it('writes no settings row: an admin-saved books_max_mb stays as it is', () => {
    expect(fifty).not.toMatch(/settings/u);
  });
});

describe('migration 20261220000130: render queue, assignment, room list and event', () => {
  it('is expand-only with a lock timeout', () => {
    expect(render).toContain("set local lock_timeout = '5s';");
    expect(render).not.toMatch(/\b(drop table|drop column|delete from public\.lesson_books)\b/iu);
    expect(render.match(/add column if not exists/gu)).toHaveLength(4);
  });

  it('enqueues lesson_book.updated with the book id only, on a status, switch or title change', () => {
    expect(render).toContain(
      'after insert or update of status, enabled, title\n  on public.lesson_books',
    );
    expect(render.match(/enqueue_domain_event\('lesson_book\.updated',/gu)).toHaveLength(2);
    expect(render.match(/jsonb_build_object\('book_id', [a-z_.]+\)\)/gu)).toHaveLength(2);
  });

  it('the room list goes through may_open_book itself', () => {
    expect(render).toContain('public.may_open_book(b.id, p_teacher)');
  });

  it('every new function runs for the service role only', () => {
    for (const fn of ['assign_lesson_book(uuid, text, uuid[])', 'lesson_room_books(uuid)']) {
      expect(render).toContain(`revoke execute on function public.${fn}`);
      expect(render).toContain(`grant execute on function public.${fn} to service_role;`);
    }
    expect(render).toContain(
      'revoke execute on function public.lesson_book_changed() from public, anon, authenticated;',
    );
  });

  it('an own book is never reassigned', () => {
    expect(render).toContain("raise exception 'book_is_own'");
  });
});
