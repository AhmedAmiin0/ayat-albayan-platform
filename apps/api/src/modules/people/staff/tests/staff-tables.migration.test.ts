import { describe, expect, it } from 'vitest';
import { BUCKETS } from '@/common/storage/storage.paths';
import { BUCKET_RULES } from '@/common/storage/store/bucket-rules';
import { staffMigration } from './staff-migrations.test-util';

// The staff migrations read as text; the rows, triggers and grants run on a real database in
// e2e/tests/people/hr-*.sql.spec.ts.
const FILES = [
  'staff_tables',
  'staff_papers',
  'staff_papers_rules',
  'staff_papers_seed',
  'staff_person_rules',
  'staff_leaders',
  'staff_user_references',
  'drive_backup_copies',
  'staff_keys',
];
const TABLES = {
  staff_tables: ['staff_departments', 'staff_members', 'staff_contracts'],
  staff_papers: ['staff_paper_kinds', 'staff_papers', 'staff_opens'],
} as const;

describe('the staff migrations (docs/83-hr.md §6)', () => {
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

  it.each(['leader_id', 'manager_id'])('deletes no row that is named as %s', (column) => {
    const { flat } = staffMigration('staff_tables');
    expect(flat).toMatch(
      new RegExp(`${column} uuid references public\\.staff_members \\(id\\)[,;]`),
    );
  });

  it('lets the API add an opening and read it, nothing more', () => {
    const { flat } = staffMigration('staff_papers');
    expect(flat).toContain('revoke all on public.staff_opens from service_role;');
    expect(flat).toContain('grant select, insert on public.staff_opens to service_role;');
  });

  it('marks an archive that took staff papers, and no row that is there already', () => {
    const { flat } = staffMigration('drive_backup_copies');
    expect(flat).toContain(
      'alter table public.drive_backup_archives add column if not exists ' +
        'with_staff_papers boolean not null default false;',
    );
  });

  it('refuses a client session another login or number for somebody on file', () => {
    const { flat } = staffMigration('staff_person_rules');
    expect(flat).toContain('if public.is_client_session() and exists (');
    for (const change of [
      'profile_id, phone_e164 on public.teachers',
      'phone_e164 on public.profiles',
    ])
      expect(flat).toContain(`create trigger staff_sign_in_guard before update of ${change}`);
  });

  it('judges a teacher a client session adds or deletes too, by the row and by the login', () => {
    const { flat } = staffMigration('staff_person_rules');
    expect(flat).toContain('m.teacher_id = v_row or m.profile_id in (v_row, v_login)');
    for (const when of [
      'insert on public.teachers for each row when (new.profile_id is not null)',
      'delete on public.teachers for each row',
    ])
      expect(flat).toContain(`before ${when} execute function public.staff_sign_in_guard();`);
  });

  it('makes the bucket private with the limits of the storage rules', () => {
    const { flat } = staffMigration('staff_papers_seed');
    const rule = BUCKET_RULES[BUCKETS.staffPapers];
    const mimes = rule.mimes.map((mime) => `'${mime}'`).join(', ');
    expect(flat).toContain(
      `values ('staff-papers', 'staff-papers', false, ${String(rule.maxBytes)}, array[${mimes}])`,
    );
  });

  it('seeds the five papers of the settings board, in its order and in both languages', () => {
    const { flat } = staffMigration('staff_papers_seed');
    const row = /\('(\w+)', '([^']+)', '([^']+)', '(\w+)', (\w+), '([^']*)', (\w+), \d\)/g;
    const seeds = [...flat.matchAll(row)];
    expect(seeds.map((m) => m.slice(1))).toEqual([
      ['contract', 'عقد العمل', 'Employment contract', 'everyone', 'true', '{60,30}', '60'],
      ['identity', 'الهوية', 'Identity document', 'everyone', 'true', '{30,7}', '12'],
      ['ijazah', 'إجازة علمية أو سند', 'Ijazah or sanad', 'teachers', 'true', '{}', 'null'],
      [
        'health_certificate',
        'شهادة صحية',
        'Health certificate',
        'teachers',
        'false',
        '{30}',
        'null',
      ],
      ['residence', 'إقامة', 'Residence permit', 'abroad', 'false', '{90,30,7}', '12'],
    ]);
  });
});
