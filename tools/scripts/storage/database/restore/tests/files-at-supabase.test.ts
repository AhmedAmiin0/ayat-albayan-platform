// files-at-supabase.sql: the files that no copy holds. A path column that it does not know would
// let a person delete the lost project with the only picture in it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8');
const COLUMNS = '../../../../../../apps/api/src/scripts/storage-move/columns.ts';
const SQL = read('../sql/files-at-supabase.sql');

/** Every column that the move to MinIO knows, and the two of the books that it leaves. */
function known(): string[] {
  const source = read(COLUMNS);
  const moved = [...source.matchAll(/table: '(\w+)',\s+column: '(\w+)'/g)];
  assert.equal(moved.length, source.match(/\btable: '/g)?.length, 'a column is written otherwise');
  const left = [...source.matchAll(/at: '(lesson_books\.\w+)'/g)];
  assert.equal(left.length, 2);
  const names = moved.map(([, table = '', column = '']) => `${table}.${column}`);
  return [...names, ...left.map(([, at = '']) => at)].toSorted();
}

test('it asks every column that holds the path of a stored file, each by its own name', () => {
  const asked = [...SQL.matchAll(/select '(\w+)\.(\w+)', (\w+) from public\.(\w+)/g)];
  for (const [, table, column, from, where] of asked) {
    assert.deepEqual([from, where], [column, table]);
  }
  const names = asked.map(([, table = '', column = '']) => `${table}.${column}`);
  assert.equal(names.length, SQL.match(/ from public\./g)?.length);
  assert.deepEqual(names.toSorted(), known());
});

test('a path without the sign of MinIO counts, and there is a last line also for none', () => {
  assert.match(SQL, /where path <> '' and path not like 'minio:%'/);
  assert.match(SQL, /coalesce\(place, 'in all'\)[\s\S]*rollup \(place\)[\s\S]*nulls last;\n$/);
});
