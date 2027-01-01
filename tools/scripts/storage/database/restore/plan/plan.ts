import type { MigrationLists, MigrationPlan } from './plan.types.ts';

// What the Supabase CLI takes for a migration; it passes over every other name.
const MIGRATION = /^(\d+)_.*\.sql$/;

/** Compares the copy's own list of migrations with the files of this checkout. */
export function planMigrations({ applied, files }: MigrationLists): MigrationPlan {
  const known = new Set(applied);
  const newest = applied.toSorted().at(-1) ?? '';
  const versionOf = (file: string): string => MIGRATION.exec(file)?.[1] ?? '';
  const migrations = files.filter((file) => MIGRATION.test(file)).sort();
  const here = new Set(migrations.map(versionOf));
  const aside = migrations.filter((file) => !known.has(versionOf(file)));
  return {
    aside,
    early: aside.filter((file) => versionOf(file) < newest),
    unknown: applied.filter((version) => !here.has(version)),
  };
}
