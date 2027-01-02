import type { Sql } from 'postgres';

// resetDb's wipe. A TRUNCATE … CASCADE reaches every table that names a profile, also those whose
// rows a migration seeded for good; these are kept aside and put back.

const SEEDED = [
  { table: 'price_lists', rows: 'version = 1' },
  { table: 'staff_paper_kinds', rows: 'key is not null' },
] as const;

/** Tables that refuse a truncate: their triggers are off only inside the wipe. */
const APPEND_ONLY = ['price_lists', 'staff_opens'] as const;

export async function truncateKeepingSeeds(sql: Sql, tables: string[]): Promise<void> {
  await sql.begin(async (tx) => {
    for (const table of APPEND_ONLY) await tx`alter table public.${tx(table)} disable trigger user`;
    for (const { table, rows } of SEEDED)
      await tx.unsafe(`create temp table kept_${table} on commit drop as
        select * from public.${table} where ${rows}`);
    if (tables.length) await tx.unsafe(`truncate ${tables.join(', ')} restart identity cascade`);
    for (const { table } of SEEDED)
      await tx.unsafe(`insert into public.${table} select * from kept_${table}`);
    for (const table of APPEND_ONLY) await tx`alter table public.${tx(table)} enable trigger user`;
  });
}
