import { STAFF_ROLES } from '@ab/catalog';
import { STAFF_IMPORT_SKIPS, STAFF_LIST_STATES } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { staffMigration } from '@/modules/people/staff/tests/staff-migrations.test-util';

// Read as text; e2e/tests/people/hr-records-*.sql.spec.ts runs them on a real database.

const FILES = [
  'staff_teacher_link',
  'staff_people',
  'staff_import',
  'staff_end',
  'staff_live',
  'staff_departments_read',
] as const;

const literalsOf = (text: string): string[] =>
  [...text.matchAll(/'(\w+)'/g)].map(([, value = '']) => value);

describe('the functions of the staff records', () => {
  it.each(FILES)('%s pins every search path and takes every function from a client', (file) => {
    const { raw, flat } = staffMigration(file);
    expect(raw.startsWith('-- module: hr\n')).toBe(true);
    expect(raw).toContain('MANUAL ROLLBACK');
    const made = [...flat.matchAll(/create or replace function (public\.\w+)\(/g)];
    expect(flat.match(/set search_path = ''/g)).toHaveLength(made.length);
    const [revoked = ''] = /revoke execute on function .*? from public, anon/.exec(flat) ?? [];
    for (const [, name = ''] of made) expect(revoked).toContain(`${name}(`);
  });

  it('gives a signed-in client one function: may it join the live topic', () => {
    const grants = FILES.flatMap((file) => [
      ...staffMigration(file).flat.matchAll(/grant \w+ on ([^;]+?) to ([^;]+);/g),
    ]);
    const toClients = grants.filter(([, , to = '']) => to !== 'service_role');
    expect(toClients.map(([, what, to]) => [what, to])).toEqual([
      ['function public.staff_live_reader()', 'authenticated'],
    ]);
  });

  it('keeps the view of names from every client', () => {
    const { flat } = staffMigration('staff_people');
    expect(flat).toContain('view public.staff_people with (security_invoker = true)');
    expect(flat).toContain('revoke all on public.staff_people from public, anon, authenticated;');
  });

  it('tells the own manager from the leader who counts, after the columns that were there', () => {
    const { flat } = staffMigration('staff_people');
    expect(flat).toContain('public.staff_leader_of(m.id) as leader_id');
    expect(flat).toContain('m.version, m.manager_id from public.staff_members m');
  });

  it('counts as staff the roles the catalog does, wherever a login is asked about', () => {
    const lists = [...staffMigration('staff_import').flat.matchAll(/p\.role in \(([^)]*)\)/g)];
    expect(lists).toHaveLength(2);
    for (const [, list = ''] of lists) expect(literalsOf(list)).toEqual([...STAFF_ROLES]);
  });

  it('answers only with the reasons and states the contracts name', () => {
    const reasons = [
      ...staffMigration('staff_import').flat.matchAll(/(?:then|select) '(\w+)'/g),
    ].map(([, reason]) => reason);
    expect(new Set(reasons)).toEqual(new Set(STAFF_IMPORT_SKIPS));
    const [, states = ''] =
      /case p_state (.*?) end/.exec(staffMigration('staff_people').flat) ?? [];
    expect(literalsOf(states)).toEqual(
      STAFF_LIST_STATES.filter((s) => s !== 'working').toReversed(),
    );
  });

  it('ends the work and takes it back only over the version that was read, never by itself', () => {
    const { flat } = staffMigration('staff_end');
    expect(flat.match(/m\.id = p_member and m\.version = p_version/g)).toHaveLength(2);
    expect(flat).toContain('function public.staff_undo_end(p_member uuid, p_version integer)');
    expect(flat).not.toContain('staff_undo_end(uuid)');
    expect(flat).not.toMatch(/create trigger|cron/);
  });

  it('gives a fixed contract no empty last day back', () => {
    const { flat } = staffMigration('staff_end');
    expect(flat).toContain("not (c.kind = 'fixed' and c.until_day_was is null)");
  });

  it('gives the end of the number that the file will show, and never the whole number', () => {
    const { flat } = staffMigration('staff_import');
    expect(flat).toContain('right(coalesce(t.phone_e164, p.phone_e164), 4)');
    expect(flat.match(/phone_e164/g)).toHaveLength(2);
    const shown = 'coalesce(t.phone_e164, p.phone_e164, m.own_phone_e164)';
    expect(staffMigration('staff_people').flat).toContain(shown);
  });

  it('says of everybody not on file yet whether they still work here', () => {
    const { flat } = staffMigration('staff_import');
    expect(flat).toContain("coalesce(t.status = 'active', true) and p.disabled_at is null");
  });
});
