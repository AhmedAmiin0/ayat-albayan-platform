import { describe, expect, it } from 'vitest';
import { logView } from '@/modules/platform/google-sync/admin/google-log.mapper';
import type { LogRow } from '@/modules/platform/google-sync/admin/google-log.types';

const row = (over: Partial<LogRow> = {}): LogRow => ({
  id: 'i1',
  kind: 'attendance_row',
  state: 'skipped',
  skip_reason: 'teacher_unmapped',
  google_id: null,
  attempts: 1,
  last_error: null,
  planned: { method: 'POST', target: 'sheets', summary: 'append' },
  updated_at: '2026-12-01T10:00:00+00:00',
  lesson_id: 'l1',
  student_id: null,
  ...over,
});
const lesson = { starts_at: '2026-12-01T10:00:00Z', lesson_students: [{ student_id: 's1' }, { student_id: 's2' }] };
const people = new Map([['s1', 'سلمى'], ['s2', 'مريم']]);

describe('logView: one sync log row named by its students and the lesson date', () => {
  it('names every student of the lesson and its local date', () => {
    const view = logView(row(), { lesson, people });
    expect(view.subject).toBe('سلمى، مريم · 2026-12-01');
    expect(view).toMatchObject({ skip_reason: 'teacher_unmapped', updated_at: '2026-12-01T10:00:00.000Z' });
    expect(view.planned).toEqual({ method: 'POST', target: 'sheets', summary: 'append' });
  });

  it('a row about one student names only that student', () => {
    expect(logView(row({ student_id: 's2' }), { lesson, people }).subject).toBe('مريم · 2026-12-01');
  });

  it('a summary row has no date, and an unknown student is left out', () => {
    const view = logView(row({ kind: 'summary_row', student_id: 'gone' }), { lesson, people });
    expect(view.subject).toBe('');
  });

  it('without a lesson: no date; a malformed plan or an unknown reason reads as none', () => {
    const view = logView(row({ planned: { x: 1 }, skip_reason: 'nope', student_id: 's1' }), { people });
    expect(view).toMatchObject({ subject: 'سلمى', planned: null, skip_reason: null });
  });
});
