import { readCopy, Red } from '../dump-text/index.ts';

const LIST = 'supabase_migrations.schema_migrations';

function versionIn(columns: string, line: string): string {
  const at = columns.split(', ').indexOf('version');
  const version = line.split('\t')[at] ?? '';
  if (!/^\d+$/.test(version)) throw new Red('the list of migrations in this copy cannot be read');
  return version;
}

/** The versions in a text of rows; none when the list of migrations is not in it. */
export async function appliedVersions(lines: AsyncIterable<string>): Promise<string[]> {
  const versions: string[] = [];
  await readCopy(lines, {
    table: () => undefined,
    row: ({ name, columns }, line) => {
      if (name === LIST) versions.push(versionIn(columns, line));
    },
    outside: () => undefined,
  });
  return versions;
}
