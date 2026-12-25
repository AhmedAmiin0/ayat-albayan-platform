import { describe, expect, it } from 'vitest';
import { functionBody, migration } from '@/common/db/migration-text.test-util';

const { sql } = migration('20261230000120_lead_move.sql');
const move = functionBody(sql, 'crm_lead_move').replace(/\s+/g, ' ');

describe('migration 20261230000120 (crm_lead_move)', () => {
  it('refuses converted and a move to the same stage', () => {
    expect(move).toContain("if p_to = 'converted' or p_from = 'converted' then raise exception");
    expect(move).toContain('p_from = p_to then raise exception');
  });

  it('is a leaf: one compare-and-set of status only, no row or phone lock', () => {
    expect(move).toContain(
      'update public.leads set status = p_to where id = p_lead and status = p_from;',
    );
    expect(move.match(/update public\./g)?.length).toBe(1);
    expect(move).not.toMatch(/for update|pg_advisory/);
  });

  it('writes the audit row in the same call, after the update, with via pipeline', () => {
    const update = move.indexOf('update public.leads');
    const audit = move.indexOf('insert into public.audit_log');
    expect(audit).toBeGreaterThan(update);
    expect(move).toContain("jsonb_build_object('status', p_to, 'via', 'pipeline')");
  });

  it('waits at most 3 s for the lead row', () => {
    expect(sql.replace(/\s+/g, ' ')).toContain("security definer set search_path = '' set lock_timeout = '3s'");
  });

  it('answers null when the row moved meanwhile', () => {
    expect(move).toContain('if not found then return null;');
  });
});
