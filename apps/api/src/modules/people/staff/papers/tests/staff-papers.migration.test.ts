import { describe, expect, it } from 'vitest';
import { staffMigration } from '@/modules/people/staff/tests/staff-migrations.test-util';

// Read as text; e2e/tests/people/hr-paper*.sql.spec.ts runs them on a real database.

const FILES = [
  'holders',
  'staff_papers_write',
  'staff_papers_live',
  'staff_papers_ending',
] as const;

describe('the functions of the staff papers', () => {
  it.each(FILES)('%s pins every search path and takes every function from a client', (file) => {
    const { raw, flat } = staffMigration(file);
    expect(raw.startsWith('-- module: hr\n')).toBe(true);
    expect(raw).toContain('MANUAL ROLLBACK');
    const made = [...flat.matchAll(/create or replace function (public\.\w+)\(/g)];
    expect(made.length).toBeGreaterThan(0);
    expect(flat.match(/set search_path = ''/g)).toHaveLength(made.length);
    const [revoked = ''] = /revoke execute on function .*? from public, anon/.exec(flat) ?? [];
    for (const [, name = ''] of made) expect(revoked).toContain(`${name}(`);
  });

  it('grants nothing to a client: only the service role calls them', () => {
    const grants = FILES.flatMap((file) => [
      ...staffMigration(file).flat.matchAll(/grant \w+ on [^;]+? to ([^;]+);/g),
    ]);
    expect(new Set(grants.map(([, to]) => to))).toEqual(new Set(['service_role']));
  });

  it('counts the system admin as a holder of every key, and no disabled login', () => {
    const { flat } = staffMigration('holders');
    expect(flat).toContain("r.is_system and r.key = 'admin'");
    expect(flat).toContain('p.disabled_at is null');
  });

  it('accepts only what still waits, and replaces only what is accepted and live', () => {
    const { flat } = staffMigration('staff_papers_write');
    const waits = 'a.accepted_at is null and a.deleted_at is null and a.replaced_by is null';
    const lives = 'o.accepted_at is not null and o.deleted_at is null and o.replaced_by is null';
    expect(flat).toContain(waits);
    expect(flat).toContain(lives);
    expect(flat).toContain('o.member_id = n.member_id and o.kind_id = n.kind_id');
  });

  it('tells a changed paper with ids only', () => {
    const { flat } = staffMigration('staff_papers_live');
    expect(flat).toContain(
      "jsonb_build_object('member_id', v_row -> 'member_id', 'paper_id', v_row -> 'id')",
    );
    expect(flat).toContain('after insert or update or delete on public.staff_papers ');
  });
});
