// Is the restored database the copy of the night?
// Usage: node --import tsx compare/cli.ts <folder>
// <folder> holds what compare.sh asked both sides: copy-rows.json, target-rows.json,
// copy-schema.sql, target-schema.sql, links.txt, outside.txt. MIGRATIONS_DIR: the folder of the
// migrations, whose names may be shown. REPORT, if set: a file for the number of each kind.
import { writeFileSync } from 'node:fs';
import { type Answer, command, Red } from '../dump-text/index.ts';
import { compare } from './compare.ts';
import { publicNames } from './names/index.ts';
import { readInputs, readMigrations } from './read.ts';
import { linesOf, reportText } from './report.ts';

function run(folder: string, { MIGRATIONS_DIR, REPORT }: NodeJS.ProcessEnv): Answer {
  if (!MIGRATIONS_DIR) throw new Red('MIGRATIONS_DIR must name the folder of the migrations');
  const result = compare(readInputs(folder));
  if (REPORT) writeFileSync(REPORT, reportText(result.differences));
  const lines = linesOf(result, publicNames(readMigrations(MIGRATIONS_DIR)));
  return { lines, red: result.differences.length > 0 };
}

await command(import.meta.url, () => run(process.argv[2] ?? '', process.env));
