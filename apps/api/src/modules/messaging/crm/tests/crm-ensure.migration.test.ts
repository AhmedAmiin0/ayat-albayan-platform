import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { migrationPath } from '@/common/db/repo-paths.test-util';

// Migration 20261222000110 (docs/77 §4) read as text: the thread_summaries path also keeps the
// conversation, contact and identity. Behaviour: e2e/tests/messaging/crm-conversations.sql.spec.ts.
const read = (f: string) => readFileSync(migrationPath(f), 'utf8').replace(/--.*$/gm, '');
const sql = read('20261222000110_crm_conversation_ensure.sql');
const prior = read('20261106001100_thread_summaries_activity.sql');

const fn = (text: string, name: string) => {
  const at = text.lastIndexOf(`create or replace function public.${name}`);
  return text.slice(at, text.indexOf('end $$;', at));
};

describe('migration 20261222000110: conversations kept by the thread trigger path', () => {
  it('copies the newest thread_summary_refresh body and only adds the ensure call', () => {
    const before = fn(prior, 'thread_summary_refresh(');
    const after = fn(sql, 'thread_summary_refresh(');
    const added = after
      .replace(before.slice(0, before.lastIndexOf('end if;')), '')
      .replace(/\s+/g, ' ')
      .trim();
    expect(added).toBe('return; end if; perform public.crm_conversation_ensure(p_phone);');
  });

  it('resolves a phone guardian (through guardian_phones) > teacher > lead', () => {
    const links = fn(sql, 'crm_phone_links');
    expect(links).toContain('coalesce(g.name, t.display_name_ar, l.name)');
    expect(links).toContain('left join public.guardian_phones gp on gp.phone_e164 = p_phone');
    expect(fn(sql, 'crm_contact_ensure')).toMatch(
      /order by coalesce\(c\.guardian_id = k\.guardian_id, false\) desc,\s+coalesce\(c\.teacher_id = k\.teacher_id, false\) desc/,
    );
  });

  it('fills conversation_id on the row itself, before insert or a phone change', () => {
    expect(sql).toMatch(
      /create trigger messages_conversation_fill before insert or update of phone_e164\s+on public\.messages for each row/,
    );
    expect(fn(sql, 'messages_conversation_fill')).toContain('new.conversation_id := coalesce(');
    expect(sql).not.toMatch(/update public\.messages/);
  });

  it('never breaks a message write over a contact race: one retry, then a warning', () => {
    const ensure = fn(sql, 'crm_conversation_ensure');
    expect(ensure).toContain('for attempt in 1..2 loop');
    expect(ensure).toContain('exception when unique_violation then');
    expect(ensure).toContain("raise warning 'crm_conversation_ensure %: %'");
  });

  it('every new function is security definer, pinned, and closed to signed-in callers', () => {
    const names = [
      'crm_phone_links(text)',
      'crm_contact_link(uuid, text)',
      'crm_contact_ensure(text)',
      'crm_conversation_ensure(text)',
      'messages_conversation_fill()',
    ];
    for (const name of names)
      expect(sql).toContain(
        `revoke all on function public.${name} from public, anon, authenticated;`,
      );
    expect(sql.match(/security definer set search_path = ''/g)?.length).toBe(6);
    expect(sql).toContain("set local lock_timeout = '5s';");
  });
});
