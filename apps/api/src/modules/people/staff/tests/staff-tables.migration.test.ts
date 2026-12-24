import { describe, expect, it } from 'vitest';
import { BUCKETS } from '@/common/storage/storage.paths';
import { BUCKET_RULES } from '@/common/storage/store/bucket-rules';
import { staffMigration } from './staff-migrations.test-util';

// The staff migrations read as text; the rows, triggers and grants run on a real database in
// e2e/tests/people/hr-*.sql.spec.ts.
const FILES = [
  'staff_tables',
  'staff_papers',
  'staff_papers_seed',
  'staff_people_rules',
  'staff_keys',
];
const TABLES = {
  staff_tables: ['staff_departments', 'staff_members', 'staff_contracts'],
  staff_papers: ['staff_paper_kinds', 'staff_papers', 'staff_opens'],
} as const;

describe('the staff migrations (docs/81-hr.md §3)', () => {
  it.each(FILES)('%s names its module, gives up a lock early and says how to undo it', (file) => {
    const { raw, flat } = staffMigration(file);
    expect(raw.split('\n')[0]).toBe('-- module: hr');
    expect(raw).toContain('MANUAL ROLLBACK');
    expect(flat).toContain("set local lock_timeout = '5s';");
    expect(flat).not.toMatch(/create policy|drop table|drop column/);
  });

  it.each(['staff_tables', 'staff_papers'] as const)('%s shuts every table to a client', (file) => {
    const { flat } = staffMigration(file);
    for (const table of TABLES[file]) {
      expect(flat).toContain(`create table if not exists public.${table} (`);
      expect(flat).toContain(`alter table public.${table} enable row level security;`);
    }
    const all = TABLES[file].map((table) => `public.${table}`).join(', ');
    expect(flat).toContain(`revoke all on ${all} from anon, authenticated;`);
  });

  it('lets the API add an opening and read it, nothing more', () => {
    const { flat } = staffMigration('staff_papers');
    expect(flat).toContain('revoke all on public.staff_opens from service_role;');
    expect(flat).toContain('grant select, insert on public.staff_opens to service_role;');
  });

  it('makes the bucket private with the limits of the storage rules', () => {
    const { flat } = staffMigration('staff_papers_seed');
    const rule = BUCKET_RULES[BUCKETS.staffPapers];
    const mimes = rule.mimes.map((mime) => `'${mime}'`).join(', ');
    expect(flat).toContain(
      `values ('staff-papers', 'staff-papers', false, ${rule.maxBytes}, array[${mimes}])`,
    );
  });

  it('seeds the five papers of the settings board, in its order', () => {
    const { flat } = staffMigration('staff_papers_seed');
    const seeds = [...flat.matchAll(/\('(\w+)', '[^']+', '(\w+)', (\w+), '([^']*)', (\w+), \d\)/g)];
    expect(seeds.map((m) => m.slice(1))).toEqual([
      ['contract', 'everyone', 'true', '{60,30}', '60'],
      ['identity', 'everyone', 'true', '{30,7}', '12'],
      ['ijazah', 'teachers', 'true', '{}', 'null'],
      ['health_certificate', 'teachers', 'false', '{30}', 'null'],
      ['residence', 'abroad', 'false', '{90,30,7}', '12'],
    ]);
  });
});

describe('the rules across rows', () => {
  const { flat } = staffMigration('staff_people_rules');

  it('take one lock before the first row, on both sides of a login', () => {
    expect(flat).toContain(
      'before insert or update of teacher_id, profile_id, manager_id on public.staff_members ' +
        'for each statement execute function public.staff_people_lock();',
    );
    expect(flat).toContain(
      'before update of profile_id on public.teachers ' +
        'for each statement execute function public.staff_people_lock();',
    );
  });

  it('pin the search path of every function and leave none to a client', () => {
    const made = flat.match(/create or replace function/g) ?? [];
    expect(flat.match(/set search_path = ''/g)).toHaveLength(made.length);
    expect(flat).toMatch(/revoke execute on function [^;]+ from public, anon, authenticated;/);
  });
});
