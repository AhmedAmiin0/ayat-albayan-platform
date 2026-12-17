import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MIGRATIONS_DIR } from '@/common/db/repo-paths.test-util';

// Read as text: no database in unit tests; the e2e invite spec runs the trigger in CI.
const strip = (s: string) => s.split('\n').filter((l) => !l.trim().startsWith('--')).join('\n');
const raw = readFileSync(join(MIGRATIONS_DIR, '20261218000260_student_invited_events.sql'), 'utf8');
const sql = strip(raw);

describe('migration 20261218000260: meeting invite events', () => {
  it('enqueues meeting_invite.created for a new student invitee only', () => {
    expect(sql).toContain('after insert on public.meeting_invitees');
    expect(sql).toContain("when (new.kind = 'student' and new.student_id is not null)");
  });

  it('carries ids only, never the phone, under an id derived from the invitee row', () => {
    expect(sql).toContain("jsonb_build_object('invitee_id', new.id, 'meeting_id', new.meeting_id)");
    expect(sql).not.toContain('phone_e164');
    expect(sql).toContain("public.domain_event_id('meeting_invite.created:' || new.id::text)");
    expect(sql).not.toContain('::uuid);');
  });

  it('is closed to clients and re-runnable', () => {
    expect(sql).toContain('revoke execute on function public.enqueue_meeting_invite_created()');
    expect(sql).toContain('drop trigger if exists meeting_invitees_student_invited');
    expect(sql).toContain("set search_path = ''");
    expect(raw).toContain('MANUAL ROLLBACK');
  });
});
