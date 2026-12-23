import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { migrationPath } from '@/common/db/repo-paths.test-util';

// Migration 20261229000620 read as text (no database in unit tests). Behaviour, every kind of
// write against a full refresh: e2e/tests/messaging/thread-summary-ticks.sql.spec.ts.
const read = (f: string) => readFileSync(migrationPath(f), 'utf8').replace(/--.*$/gm, '');
const sql = read('20261229000620_thread_summary_ticks.sql');
const prior = read('20261222000110_crm_conversation_ensure.sql');

const fn = (text: string, name: string) => {
  const at = text.lastIndexOf(`create or replace function public.${name}`);
  return text.slice(at, text.indexOf('end $$;', at));
};
const flat = (s: string) => s.replace(/\s+/g, ' ').trim();

describe('migration 20261229000620: less work per status tick', () => {
  it('the recompute is the newest refresh body without its conversation pass', () => {
    const before = fn(prior, 'thread_summary_refresh(');
    const after = fn(sql, 'thread_summary_recompute(');
    const shared = (s: string) => s.slice(s.indexOf('begin'), s.indexOf('if not found then'));
    expect(flat(shared(after))).toBe(flat(shared(before)));
    expect(after).not.toContain('crm_conversation_ensure');
    // DELETE resets FOUND: the answer is fixed before it, so an emptied phone gets no ensure.
    expect(flat(after)).toContain(
      'if not found then delete from public.thread_summaries where phone_e164 = p_phone; return false; end if; return true;',
    );
  });

  it('the refresh keeps its result: the recompute, then the conversation pass', () => {
    expect(flat(fn(sql, 'thread_summary_refresh('))).toContain(
      'if public.thread_summary_recompute(p_phone) then perform public.crm_conversation_ensure(p_phone); end if;',
    );
  });

  it('locks every phone first in refresh_all order; a moved row still refreshes in full', () => {
    const trigger = flat(fn(sql, 'thread_summaries_on_update('));
    expect(trigger).toContain('order by hashtext(d.x), d.x loop perform pg_advisory_xact_lock(850, hashtext(p));');
    expect(trigger).toContain('perform public.thread_summary_refresh_all(array( select unnest(array[o.phone_e164::text, n.phone_e164::text])');
    expect(trigger.indexOf('pg_advisory_xact_lock')).toBeLessThan(trigger.indexOf('thread_summary_refresh_all'));
  });

  it('a status alone recomputes only for the summary\'s last message (or no summary)', () => {
    expect(flat(fn(sql, 'thread_summaries_on_update('))).toContain(
      'or (o.status is distinct from n.status and (s.phone_e164 is null or s.last_message_id = n.id))',
    );
  });
});
