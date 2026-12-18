import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { migrationPath } from '@/common/db/repo-paths.test-util';

// Migrations 20261222000120 (backfill) and 130 (parity) read as text; both run on a real database
// in e2e/tests/messaging/crm-conversations.sql.spec.ts (zero gaps, re-runnable).
const read = (f: string) => readFileSync(migrationPath(f), 'utf8');
const backfill = read('20261222000120_crm_backfill.sql').replace(/--.*$/gm, '');
const parityRaw = read('20261222000130_crm_parity.sql');
const parity = parityRaw.replace(/--.*$/gm, '');

describe('migration 20261222000120: the backfill', () => {
  it('works in batches of 500 phones and only on what is still missing', () => {
    expect(backfill.match(/limit 500/g)).toHaveLength(2);
    expect(backfill).toContain(
      'perform public.crm_conversation_ensure(x) from unnest(v_phones) x;',
    );
    expect(backfill).toContain('and m.conversation_id is null');
  });

  it('pauses the broadcast, the summary refresh and the sync stamp, and turns them back on', () => {
    for (const t of [
      'messages_inbox_live_update',
      'thread_summaries_update',
      'messages_set_updated_at',
    ]) {
      expect(backfill).toContain(`alter table public.messages disable trigger ${t};`);
      expect(backfill).toContain(`alter table public.messages enable trigger ${t};`);
    }
  });

  it('has a lock timeout', () => {
    expect(backfill).toContain("set local lock_timeout = '5s';");
  });
});

describe('migration 20261222000130: crm_conversation_parity()', () => {
  it('returns the totals and the four gap counts', () => {
    expect(parity).toMatch(
      /returns table \(\s+summaries bigint,\s+conversations bigint,\s+summary_gaps bigint,\s+message_gaps bigint,\s+wrong_conversation_gaps bigint,\s+identity_gaps bigint\s+\)/,
    );
  });

  it('judges identities by the same precedence as the resolver', () => {
    expect(parity).toContain('cross join lateral public.crm_phone_links(i.external_id) k');
    expect(parity).toContain('coalesce(r.guardian_id, r.teacher_id, r.lead_id) as top_link');
    expect(parity).toContain('h.holder is distinct from h.contact_id');
  });

  it('is for the service role only, with a rollback note', () => {
    expect(parity).toContain(
      'revoke all on function public.crm_conversation_parity() from public, anon, authenticated;',
    );
    expect(parity).toContain(
      'grant execute on function public.crm_conversation_parity() to service_role;',
    );
    expect(parityRaw).toContain('MANUAL ROLLBACK');
  });
});
