import { describe, expect, it } from 'vitest';
import { staffMigration } from './staff-migrations.test-util';

// The rules between rows, read as text; e2e/tests/people/hr-*.sql.spec.ts runs them.

const TRIGGER = /create trigger (\w+) (?:before|after) (.+?) on public\.(\w+) for each/g;

/** «trigger table: when it fires», each trigger of a migration. */
const triggersOf = (name: string): string[] =>
  [...staffMigration(name).flat.matchAll(TRIGGER)].map(
    ([, trigger = '', when = '', table = '']) => `${trigger} ${table}: ${when}`,
  );

describe('the rules between staff rows (docs/81-hr.md §4, §6)', () => {
  it('take the one lock on every write that can break them', () => {
    const locks = ['staff_person_rules', 'staff_leaders']
      .flatMap(triggersOf)
      .filter((line) => line.startsWith('staff_people_lock '));
    expect(locks).toEqual([
      'staff_people_lock staff_members: insert or update of teacher_id, profile_id, manager_id, department_id',
      'staff_people_lock teachers: delete or update of profile_id',
      'staff_people_lock profiles: delete',
      'staff_people_lock staff_departments: insert or update of leader_id',
    ]);
  });

  it('walk the leaders with the function that every list asks', () => {
    const { flat } = staffMigration('staff_leaders');
    expect(flat.match(/select public\.staff_leader_of\(/g)).toHaveLength(2);
    expect(flat).toContain("raise exception 'manager_circle';");
    expect(flat).toContain(
      'grant execute on function public.staff_leader_of(uuid) to service_role;',
    );
  });

  it('answer 409 for a login that is on another row', () => {
    const { flat } = staffMigration('staff_person_rules');
    expect(flat).toContain("using errcode = '23505', constraint = 'staff_members_one_person';");
    expect(flat).toContain("raise exception 'login_mismatch';");
  });

  it.each(['staff_papers_rules', 'staff_person_rules', 'staff_leaders', 'staff_user_references'])(
    '%s pins the search path of every function and leaves none to a client',
    (file) => {
      const { flat } = staffMigration(file);
      const made = [...flat.matchAll(/create or replace function (public\.\w+)\(/g)];
      expect(flat.match(/set search_path = ''/g)).toHaveLength(made.length);
      for (const [, name = ''] of made.filter(([, n]) => n !== 'public.staff_opens_append_only'))
        expect(flat).toMatch(
          new RegExp(`revoke (execute|all) on function [^;]*${name}\\([^;]* from public, anon`),
        );
    },
  );

  it('count the staff row as a link of the login, the rest as before', () => {
    const { flat } = staffMigration('user_references');
    const now = staffMigration('staff_user_references').flat;
    const body = (sql: string) => sql.slice(sql.indexOf('create or replace function'));
    expect(body(now).replace(", 'staff_members'", '')).toBe(body(flat));
  });
});
