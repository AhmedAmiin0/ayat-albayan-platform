import { describe, expect, it } from 'vitest';
import { functionBody, migration } from '@/common/db/migration-text.test-util';

const page = migration('20261229000150_contact_page.sql');
const phase2 = migration('20261227000130_inbox_page.sql');
const parity = migration('20261229000180_contact_parity.sql');
const phase1Parity = migration('20261222000130_crm_parity.sql');

const queryOf = (body: string): string => body.slice(body.indexOf('return query'));

describe('migration 20261229000150: one visibility rule for the inbox and contacts', () => {
  it('leaves the inbox page query exactly as phase 2 wrote it', () => {
    expect(queryOf(functionBody(page.sql, 'crm_inbox_page'))).toBe(
      queryOf(functionBody(phase2.sql, 'crm_inbox_page')),
    );
  });

  it('reads the inbox inputs from crm_inbox_scope', () => {
    expect(functionBody(page.sql, 'crm_inbox_page')).toContain(
      'from public.crm_inbox_scope(p_viewer, p_as_role) s;',
    );
    const scope = functionBody(page.sql, 'crm_inbox_scope');
    expect(scope).toContain(
      "v_base in ('admin', 'sales') or public.crm_inbox_holds(v_role, 'inbox.read_all')",
    );
    expect(scope).toContain('public.teacher_thread_phones(v_teacher)');
  });

  it('needs contacts.read and refuses the teacher role whatever its keys say', () => {
    const body = functionBody(page.sql, 'crm_contacts_visible');
    expect(body).toContain("if v_role is null or v_base = 'teacher'");
    expect(body).toContain("not public.crm_inbox_holds(v_role, 'contacts.read')");
  });

  it('shows teacher-only contacts to the admin alone and hides emptied ones', () => {
    const body = functionBody(page.sql, 'crm_contacts_visible');
    expect(body).toContain(
      'not (k.teacher_id is not null and k.guardian_id is null and k.lead_id is null)',
    );
    expect(body).toContain('where k.emptied_at is null');
  });

  it('applies the inbox rule per chat, and every-chat viewers to chat-less contacts', () => {
    const body = functionBody(page.sql, 'crm_contacts_visible');
    expect(body).toContain('(lc.id is null and v_everyone)');
    expect(body).toContain('(v_claim and cv.assignee_id is null)');
  });

  it("never lists a contact on one of the academy's own numbers", () => {
    expect(functionBody(page.sql, 'crm_contacts_visible')).toContain(
      'join public.wa_numbers w on w.display_phone_e164 = i.external_id',
    );
  });

  it("ranks all eight student statuses for a family's stage", () => {
    expect(page.flat).toContain(
      "array['active', 'pending_renewal', 'trial', 'pending_subscription', 'new', 'paused', " +
        "'expired', 'churned']",
    );
  });

  it('pages by keyset and filters in SQL', () => {
    const body = functionBody(page.sql, 'crm_contacts_page');
    expect(body).toContain("order by coalesce(v.last_contact_at, '-infinity'::timestamptz) desc");
    expect(body).toContain('limit least(greatest(coalesce(p_limit, 25), 1), 100) + 1;');
    expect(body).toContain("k.search_text like '%' || v_fold || '%'");
    expect(body).toContain('f.field_id = p_field');
  });

  it('is for the service role only', () => {
    expect(page.sql).not.toMatch(/grant execute[^;]*to authenticated/);
  });
});

describe('migration 20261229000180: parity learns merges', () => {
  it('keeps the same columns', () => {
    const cols = (sql: string): string => sql.slice(sql.indexOf('returns table'), sql.indexOf(')'));
    expect(cols(parity.sql)).toBe(cols(phase1Parity.sql));
  });

  it('does not count a recorded merge, and still counts a held-elsewhere gap', () => {
    expect(parity.flat).toContain(
      'h.holder is null and exists (select 1 from public.contact_merges x where x.kept_id = h.contact_id and x.merged_lead_id = h.top_link)',
    );
    expect(parity.flat).toContain('h.holder is distinct from h.contact_id');
  });
});
