import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { migrationPath } from '@/common/db/repo-paths.test-util';

// Migration 20270102000220 read as text; the starts run on a real database in
// e2e/tests/messaging/crm-automation-start.sql.spec.ts.
const raw = readFileSync(migrationPath('20270102000220_automation_start.sql'), 'utf8');
const sql = raw.replace(/--.*$/gm, '');
/** One function's text: from its create to the next create (or the grants). */
const body = (name: string) => {
  const at = sql.indexOf(`create or replace function public.${name}(`);
  const next = sql.indexOf('create or replace function', at + 1);
  return sql.slice(at, next > 0 ? next : sql.indexOf('revoke all', at));
};

describe('migration 20270102000220: how a run starts', () => {
  it('has a lock timeout and a manual rollback naming the earlier bodies', () => {
    expect(sql).toContain("set local lock_timeout = '5s';");
    expect(raw).toContain('20261229000170_contact_import_apply.sql');
  });

  it('writes nothing while the section is off', () => {
    expect(body('crm_automation_start')).toMatch(
      /if not public\.crm_automations_on\(\) then\s+return v_none;/,
    );
  });

  it('starts nothing from an imported tag, and nothing below depth 3', () => {
    const start = body('crm_automation_start');
    expect(start).toContain("if v_via is null or v_via = 'import' then");
    expect(start).toContain('if v_depth > 3 then');
  });

  it('marks the import’s tags in its own transaction, the one change of its body', () => {
    const apply = body('crm_contacts_import_apply');
    expect(apply).toContain("crm_contacts_tag_via(v_contact, t::uuid, p_by, 'import', null)");
    expect(apply).not.toContain('crm_contacts_tag_one');
  });

  it('inserts with on conflict do nothing and locks no automation row', () => {
    const start = body('crm_automation_start');
    expect(start).toContain('on conflict do nothing;');
    expect(start).not.toMatch(/for (update|share)/);
  });

  it('keeps out who rule 2 keeps out', () => {
    const who = body('crm_automation_excluded');
    const parts = ['teacher_id is not null', 'p.role not in', 'job_applicants'];
    parts.push('display_phone_e164', 'g.student_id is not null', 'follow_up_paused');
    for (const part of [...parts, 'not p_families']) expect(who).toContain(part);
  });

  it('tells the tag event exactly as before, same key and id', () => {
    expect(body('crm_contacts_tag_via')).toContain(
      "md5('contact-tag:' || p_contact || ':' || p_tag || ':' || extract(epoch from v_at))::uuid",
    );
  });
});
