import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MINIO_MARK } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { MIGRATIONS_DIR } from '@/common/db/repo-paths.test-util';

// The file check read as text (no database in unit tests). It must hold a Supabase path, the
// «minio:» one the active store returns (docs/45) and the storage move's rewrite of an old row.
const strip = (s: string) =>
  s
    .split('\n')
    .filter((l) => !l.trim().startsWith('--'))
    .join('\n');
const sql = strip(
  readFileSync(join(MIGRATIONS_DIR, '20261218000300_lesson_resources.sql'), 'utf8'),
);
const fileCheck = /constraint lesson_resources_file_check check \(([\s\S]*?)\n {2}\),/u.exec(
  sql,
)?.[1];

describe('migration 20261218000300: a file sits in its own lesson folder, in either store', () => {
  it("accepts the lesson's own folder, unmarked or marked «minio:»", () => {
    expect(fileCheck).toContain("storage_path like lesson_id::text || '/%'");
    expect(fileCheck).toContain(`storage_path like '${MINIO_MARK}' || lesson_id::text || '/%'`);
  });

  it('names no other folder: every pattern starts at the lesson id or the marker', () => {
    expect(fileCheck?.match(/storage_path like /gu)).toHaveLength(2);
    expect(fileCheck).not.toContain("like '%");
  });
});
