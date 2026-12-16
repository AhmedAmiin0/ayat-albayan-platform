import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MIGRATIONS_DIR } from '@/common/db/repo-paths.test-util';

// Migration 20261218000220 (docs/72 Part 7 item 2). No database runs in unit tests: this pins its
// shape; the e2e spec teaching/teacher-lesson-moves.spec.ts reads the outbox rows it writes.
const sql = readFileSync(
  join(MIGRATIONS_DIR, '20261218000220_reschedule_request_events.sql'),
  'utf8',
);
const code = sql
  .split('\n')
  .filter((l) => !l.trimStart().startsWith('--'))
  .join('\n');

describe('migration 20261218000220: reschedule request events', () => {
  it('enqueues both kinds through the outbox, family requests only', () => {
    expect(code).toContain("v_kind := 'reschedule_request.created'");
    expect(code).toContain("v_kind := 'reschedule_request.answered'");
    expect(code).toContain("if new.requested_by <> 'family' then");
    expect(code).toContain('perform public.enqueue_domain_event(v_kind, v_payload, v_hash::uuid)');
  });

  it('answers accepted only once the move is linked, declined on pending → rejected', () => {
    expect(code).toContain("new.status = 'approved' and old.new_lesson_id is null");
    expect(code).toContain("old.status = 'pending' and new.status = 'rejected'");
    expect(code).toContain("jsonb_build_object('accepted', true)");
    expect(code).toContain("jsonb_build_object('accepted', false)");
  });

  it('derives a deterministic RFC 4122 shaped id from the kind and the request', () => {
    expect(code).toContain("md5(v_kind || ':' || new.id::text)");
    expect(code).toContain("placing '5' from 13 for 1");
    expect(code).not.toContain('gen_random_uuid');
  });

  it('is re-runnable and locked down', () => {
    expect(code).toContain('create or replace function public.lesson_proposals_domain_events()');
    expect(code).toContain('drop trigger if exists lesson_proposals_domain_events');
    expect(code).toContain("security definer set search_path = ''");
    expect(code).toContain('from public, anon, authenticated');
    expect(code).toContain('create index if not exists channel_messages_card_request_idx');
  });
});
