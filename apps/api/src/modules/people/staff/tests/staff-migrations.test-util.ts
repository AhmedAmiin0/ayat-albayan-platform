import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MIGRATIONS_DIR } from '@/common/db/repo-paths.test-util';

/** A migration by its name without the number, which may change at the merge. */
export function staffMigration(name: string): { raw: string; flat: string } {
  const files = readdirSync(MIGRATIONS_DIR).filter((f) => f.replace(/^\d+_/, '') === `${name}.sql`);
  const [file, ...others] = files;
  if (!file || others.length > 0) throw new Error(`not one migration is named ${name}`);
  const raw = readFileSync(join(MIGRATIONS_DIR, file), 'utf8');
  return { raw, flat: raw.replace(/--.*$/gm, '').replace(/\s+/g, ' ') };
}
