import type { PortalHistory } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { lastHeldLessonId } from './history';

const row = (lesson_id: string, outcome: 'attended' | 'absent'): PortalHistory['rows'][number] => ({
  ...{ lesson_id, starts_at: '2026-12-16T16:00:00.000Z', ends_at: '2026-12-16T16:30:00.000Z' },
  ...{ teacher: { display_name_ar: 'أبرار', display_name_en: null }, outcome, absence_reason: null, report_id: null },
  recording_id: null,
});
const page = (rows: PortalHistory['rows']): PortalHistory => ({ rows, next_cursor: null });

describe('lastHeldLessonId: the lesson whose materials stay after it ends', () => {
  it('the newest attended lesson of the first page', () => {
    expect(lastHeldLessonId([page([row('l2', 'attended'), row('l1', 'attended')])])).toBe('l2');
  });

  it('skips a row of another list; none loaded or none attended is null', () => {
    expect(lastHeldLessonId([page([row('l3', 'absent'), row('l2', 'attended')])])).toBe('l2');
    expect(lastHeldLessonId(undefined)).toBeNull();
    expect(lastHeldLessonId([page([])])).toBeNull();
  });
});
