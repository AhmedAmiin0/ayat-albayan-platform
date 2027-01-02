import { describe, expect, it } from 'vitest';
import { functionBody, migration } from '@/common/db/migration-text.test-util';

const status = migration('20261229000140_contact_status_follow.sql');
const phase2 = migration('20261227000110_inbox_status.sql');

const lines = (body: string): string[] =>
  body
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

describe('migration 20261229000140: a chat nobody closed opens on its first message', () => {
  it('keeps every phase 2 rule, word for word', () => {
    const now = lines(functionBody(status.sql, 'crm_inbox_status_follow'));
    for (const line of lines(functionBody(phase2.sql, 'crm_inbox_status_follow')))
      expect(now).toContain(line);
  });

  it('returns early only for a message with no chat before opening a never-closed chat', () => {
    const body = functionBody(status.flat, 'crm_inbox_status_follow');
    const open = body.indexOf("c.status = 'closed' and c.closed_at is null");
    expect(body).toContain('begin if new.conversation_id is null then return null; end if;');
    expect(open).toBeGreaterThan(0);
    expect(open).toBeLessThan(body.indexOf("new.created_at < now() - interval '1 day' or"));
  });

  it('leaves a fresh inbound message to the inbound rule, in one update', () => {
    expect(status.flat).toContain(
      "and not (new.direction = 'inbound' and new.created_at >= now() - interval '1 day'",
    );
  });

  it("takes the phone's lock before the first update, only when the message can move the chat", () => {
    const body = functionBody(status.flat, 'crm_inbox_status_follow');
    const lock = body.indexOf(
      'perform pg_advisory_xact_lock(850, hashtext(new.phone_e164::text));',
    );
    expect(lock).toBeGreaterThan(body.indexOf('if new.conversation_id is null then return null;'));
    expect(lock).toBeLessThan(body.indexOf('update public.conversations c'));
    expect(body).toContain(
      "if ((new.direction = 'inbound' or new.created_by is not null) and not " +
        'public.message_is_reaction(new.interactive_payload)) or exists ( select 1 from ' +
        'public.conversations c where c.id = new.conversation_id and ' +
        "c.status = 'closed' and c.closed_at is null ) then perform pg_advisory_xact_lock",
    );
  });

  it("takes no phone lock for a family's edit, delete or reaction on a chat that had messages", () => {
    const body = functionBody(status.flat, 'crm_inbox_status_follow');
    const guard = body.slice(0, body.indexOf('perform pg_advisory_xact_lock'));
    expect(guard).toContain('and not public.message_is_reaction(new.interactive_payload))');
    expect(status.raw).toMatch(/automated or hidden too, on a chat that\n-- never had a message/);
  });

  it('no longer looks for an earlier message', () => {
    expect(status.flat).not.toContain('m.id <> new.id');
  });
});
