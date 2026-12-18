import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MIGRATIONS_DIR } from '@/common/db/repo-paths.test-util';

// The highlight migration read as text; e2e/tests/teaching/page-marks-highlight.sql.spec.ts runs
// it for real (a band needs its size and colour, a ring refuses them, a replay saves once).
const read = (file: string) =>
  readFileSync(join(MIGRATIONS_DIR, file), 'utf8')
    .split('\n')
    .filter((l) => !l.trim().startsWith('--'))
    .join('\n');
const sql = read('20261223000100_page_mark_highlights.sql');
const grant = read('20261223000110_books_upload_own_teachers.sql');

describe('migration 20261223000100: highlighter bands in lesson_page_marks', () => {
  it('is expand-only: nullable columns, no drop of a column or table, with a lock timeout', () => {
    expect(sql).toContain("set local lock_timeout = '5s';");
    expect(sql.match(/add column if not exists \w+ (real|text)[,;]/gu)).toHaveLength(3);
    expect(sql).not.toMatch(/drop (column|table)|not null default|set not null/iu);
  });

  it('takes the highlight kind and ties w, h and color to it alone', () => {
    expect(sql).toContain("check (kind in ('mistake', 'tajweed', 'note', 'highlight'))");
    const band = /lesson_page_marks_band_check check \(([\s\S]*?)\) not valid;/u.exec(sql)?.[1];
    expect(band).toContain('w is not null and h is not null and color is not null');
    expect(band).toContain('else w is null and h is null and color is null');
    expect(band).toContain("color in ('yellow', 'green', 'pink')");
    expect(band).toContain('h >= 0.02');
  });

  it('saves a band through the same batch function, still service role only', () => {
    expect(sql).toMatch(/w real, h real, color text\)/u);
    expect(sql).toContain('on conflict (lesson_id, student_id, id) do update');
    expect(sql).toMatch(/is distinct from \(excluded\.kind, excluded\.note, excluded\.w/u);
    expect(sql).toContain('from public, anon, authenticated;');
  });
});

describe('migration 20261223000110: every teacher may upload own books', () => {
  it('grants books.upload_own to the system teacher role, idempotently', () => {
    expect(grant).toMatch(/'books\.upload_own' from public\.roles r where r\.is_system/u);
    expect(grant).toContain("r.key in ('admin', 'teacher')");
    expect(grant).toContain('on conflict do nothing;');
  });
});
