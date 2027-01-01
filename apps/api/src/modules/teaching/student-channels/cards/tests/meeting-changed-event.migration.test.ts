import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MIGRATIONS_DIR } from '@/common/db/repo-paths.test-util';

// Read as text: no database in unit tests; e2e meeting-changed.api.spec.ts runs the trigger in CI.
const FILE = '20261229000640_meeting_changed_event.sql';
const raw = readFileSync(join(MIGRATIONS_DIR, FILE), 'utf8');
const sql = raw
  .split('\n')
  .filter((l) => !l.trim().startsWith('--'))
  .join('\n');
const WATCHED = ['ends_at', 'cancelled_at', 'revoked', 'starts_at', 'planned_end_at'];

describe('migration: a meeting that ended, was cancelled or moved', () => {
  it('fires on the time and end columns only, and only when a value differs', () => {
    expect(sql).toContain(`after update of ${WATCHED.join(', ')} on public.meetings`);
    for (const column of WATCHED)
      expect(sql).toContain(`old.${column} is distinct from new.${column}`);
    expect(sql).not.toContain('title');
  });

  it('enqueues the id alone, each change a new event', () => {
    expect(sql).toContain("'meeting.changed', jsonb_build_object('meeting_id', new.id));");
    expect(sql).not.toContain('domain_event_id');
  });

  it('is closed to clients and re-runnable', () => {
    expect(sql).toContain(
      'revoke execute on function public.enqueue_meeting_changed() from public, anon, authenticated;',
    );
    expect(sql).toContain("security definer set search_path = ''");
    expect(sql).toContain('drop trigger if exists meetings_changed on public.meetings;');
    expect(raw).toContain('MANUAL ROLLBACK');
  });

  it('indexes the running read by student', () => {
    expect(sql).toContain('create index if not exists meeting_invitees_by_student_idx');
    expect(sql).toContain('on public.meeting_invitees (student_id, meeting_id)');
    expect(sql).toContain('where student_id is not null');
  });
});
