import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MIGRATIONS_DIR } from '@/common/db/repo-paths.test-util';

/** A migration by its name without the number, which may change at the merge. */
export function staffMigration(name: string): { raw: string; flat: string } {
  const files = readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith(`_${name}.sql`));
  if (files.length !== 1) throw new Error(`${files.length} migrations are named ${name}`);
  const raw = readFileSync(join(MIGRATIONS_DIR, files[0] ?? ''), 'utf8');
  return { raw, flat: raw.replace(/--.*$/gm, '').replace(/\s+/g, ' ') };
}
