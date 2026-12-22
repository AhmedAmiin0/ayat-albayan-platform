import { typedBookSchema, typedPages } from '@ab/shared';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { migrationPath, REPO_ROOT } from '@/common/db/repo-paths.test-util';

// docs/74 Phase 2: the typed books' verses come only from docs/books/*.json. The seed migration
// must hold each file exactly, with the version and page count the code computes from it.
const seed = readFileSync(migrationPath('20261229000210_seed_typed_books.sql'), 'utf8');
const fileText = (name: string): string =>
  readFileSync(join(REPO_ROOT, 'docs', 'books', `${name}.json`), 'utf8');

const BOOKS = [
  { file: 'tuhfat-al-atfal', id: 'a7b10000-0000-4000-8000-000000000001', verses: 61 },
  { file: 'al-jazariyyah', id: 'a7b10000-0000-4000-8000-000000000002', verses: 109 },
] as const;

const escaped = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');

function seeded(id: string) {
  const row = new RegExp(
    `values \\('${escaped(id)}', '[^']+', '(\\w+)', '(\\w+)', (\\d+),\\s+'([0-9a-f]{64})', ` +
      `'(\\w+)', (true|false)\\)`,
    'u',
  ).exec(seed);
  const body = new RegExp(
    `'${escaped(id)}', '([0-9a-f]{64})', \\$book\\$([\\s\\S]*?)\\$book\\$`,
    'u',
  ).exec(seed);
  if (!row || !body) throw new Error(`no seed for ${id}`);
  const [, kind, status, pages, version, audience, enabled] = row;
  return {
    kind,
    status,
    pages: Number(pages),
    version,
    audience,
    enabled,
    textVersion: body[1],
    body: body[2],
  };
}

describe.each(BOOKS)('seed of $file (20261229000210)', ({ file, id, verses }) => {
  const s = seeded(id);
  const book = JSON.parse(fileText(file)) as unknown;

  it('holds exactly the text of the file', () => {
    expect(s.body).toBe(fileText(file).trimEnd());
    expect(JSON.parse(s.body ?? '')).toEqual(book);
  });

  it(`is a valid typed book of ${verses} verses`, () => {
    const parsed = typedBookSchema.parse(book);
    expect(parsed.chapters.flatMap((c) => c.verses)).toHaveLength(verses);
  });

  it('is versioned by the sha256 of its text, the same on the book and its text row', () => {
    const sha = createHash('sha256').update(JSON.stringify(book)).digest('hex');
    expect(s.version).toBe(sha);
    expect(s.textVersion).toBe(sha);
  });

  it('counts its pages with the shared split', () => {
    expect(s.pages).toBe(typedPages(typedBookSchema.parse(book)).length);
  });

  it('is a ready typed book for all teachers, seeded switched off', () => {
    expect([s.kind, s.status, s.audience, s.enabled]).toEqual([
      'text',
      'ready',
      'all_teachers',
      'false',
    ]);
  });
});

describe('typed books schema (20261229000200)', () => {
  const sql = readFileSync(migrationPath('20261229000200_typed_lesson_books.sql'), 'utf8');

  it('lets a book be a PDF or typed, and keeps RLS on the text table', () => {
    expect(sql).toContain("check (kind in ('pdf', 'text')) not valid");
    expect(sql).toContain('alter table public.lesson_book_texts enable row level security;');
    expect(sql).not.toMatch(/for (insert|update|delete|all) to authenticated/u);
  });

  it('a mark is a spot or a word, never both, and a highlight is always a spot', () => {
    expect(sql).toContain('then y is not null and verse is null and half is null');
    expect(sql).toContain("else y is null and kind <> 'highlight'");
  });

  it('the old room list stays PDF only for copies that predate typed books', () => {
    const old =
      /function public\.lesson_room_books\(p_teacher uuid\)[\s\S]*?\$\$([\s\S]*?)\$\$/u.exec(sql);
    expect(old?.[1]).toContain("b.kind = 'pdf'");
  });
});
