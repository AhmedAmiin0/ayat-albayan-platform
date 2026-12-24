// Which migration files must not run before this copy is loaded?
// Usage: node --import tsx plan/cli.ts <folder>
// <folder> holds applied.txt (the rows of the copy's list of migrations, from pg_restore) and
// files.txt (the names in the folder of migrations, one a line); aside.txt is written there.
import { createReadStream, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { type Answer, command, linesOf, Red } from '../dump-text/index.ts';
import { planMigrations } from './plan.ts';
import type { MigrationLists } from './plan.types.ts';
import { appliedVersions } from './versions.ts';

async function listsIn(folder: string): Promise<MigrationLists> {
  const rows = createReadStream(join(folder, 'applied.txt'), 'latin1');
  const applied = await appliedVersions(linesOf(rows));
  const files = readFileSync(join(folder, 'files.txt'), 'utf8').split('\n').filter(Boolean);
  return { applied, files };
}

async function run(folder: string): Promise<Answer> {
  const lists = await listsIn(folder);
  const { aside, early, unknown } = planMigrations(lists);
  if (lists.applied.length === 0) throw new Red('this copy has no list of migrations');
  if (unknown.length > 0)
    throw new Red(`the copy knows ${unknown.length} migrations that this checkout does not have`);
  writeFileSync(join(folder, 'aside.txt'), aside.map((file) => `${file}\n`).join(''));
  const totals =
    `migrations: ${lists.files.length} files, ${lists.applied.length} in the copy, ` +
    `${aside.length} set aside, ${early.length} of them older than the newest in the copy`;
  return { lines: [totals], red: false };
}

await command(import.meta.url, () => run(process.argv[2] ?? ''));
