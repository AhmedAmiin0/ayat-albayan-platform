// Usage: pg_restore --data-only … | node --import tsx dump-text/rows-cli.ts <out.json>
// Writes how many rows each table has and a print of them. Silent when all is well.
import { writeFileSync } from 'node:fs';
import { type Answer, command } from './command/index.ts';
import { linesOf } from './lines.ts';
import { readRows } from './rows.ts';

async function run(out: string): Promise<Answer> {
  const digest = await readRows(linesOf(process.stdin.setEncoding('latin1')));
  writeFileSync(out, JSON.stringify(digest));
  return { lines: [], red: false };
}

await command(import.meta.url, () => run(process.argv[2] ?? ''));
