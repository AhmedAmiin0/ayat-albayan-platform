import type { LessonView } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import {
  familyRequestsOf,
  lastHeldOf,
  lessonStarted,
  materialLessons,
  panelLessonsWindow,
  pickedMaterial,
} from '../teacher-panel';
import { teacherPanelLessonsQueryOptions } from '../teacher-panel.query-options';

const STUDENT = 'b1111111-1111-4111-8111-111111111111';
const OTHER = 'b2222222-2222-4222-8222-222222222222';
const NOW = '2026-12-18T10:00:00.000Z';
type Row = Pick<LessonView, 'id' | 'starts_at' | 'status' | 'pending_proposal'> & {
  student?: string;
};
/** The fields the panel reads; the rest of a lesson view does not matter here. */
const lesson = (id: string, over: Partial<Row> = {}): LessonView => {
  const row = { starts_at: '2026-12-20T14:00:00.000Z', status: 'scheduled' as const, ...over };
  return {
    ...({} as LessonView),
    ...{ id, pending_proposal: null, ...row },
    students: [{ ...({} as LessonView['students'][number]), id: over.student ?? STUDENT }],
  };
};
const asked = (by: 'family' | 'teacher') => ({
  id: `p-${by}`,
  proposed_starts_at: '2026-12-21T15:00:00.000Z',
  note: null,
  created_at: NOW,
  requested_by: by,
});

describe('panelLessonsWindow', () => {
  it('a month either side of the server day, the same key all day long', () => {
    expect(panelLessonsWindow(NOW)).toEqual({
      from: '2026-11-18T00:00:00.000Z',
      to: '2027-01-17T00:00:00.000Z',
    });
    expect(panelLessonsWindow('2026-12-18T23:59:59.000Z')).toEqual(panelLessonsWindow(NOW));
  });
});

describe('familyRequestsOf', () => {
  it('the family requests on this student lessons only, soonest first', () => {
    const lessons = [
      lesson('l3', { starts_at: '2026-12-25T14:00:00.000Z', pending_proposal: asked('family') }),
      lesson('l1', { pending_proposal: asked('family') }),
      lesson('l2', { pending_proposal: asked('teacher') }),
      lesson('l4', { pending_proposal: asked('family'), student: OTHER }),
      lesson('l5'),
    ];
    expect(familyRequestsOf(lessons, STUDENT).map((r) => r.lessonId)).toEqual(['l1', 'l3']);
    expect(familyRequestsOf(lessons, STUDENT)[0]).toEqual({
      requestId: 'p-family',
      lessonId: 'l1',
      startsAt: '2026-12-20T14:00:00.000Z',
      proposedStartsAt: '2026-12-21T15:00:00.000Z',
      note: null,
    });
  });

  it('nothing while loading', () => {
    expect(familyRequestsOf(undefined, STUDENT)).toEqual([]);
  });
});

describe('lastHeldOf', () => {
  it('the latest held lesson of this student before now; a missed or future one is not', () => {
    const lessons = [
      lesson('old', { starts_at: '2026-12-01T14:00:00.000Z', status: 'completed' }),
      lesson('late', { starts_at: '2026-12-10T14:00:00.000Z', status: 'late' }),
      lesson('absent', { starts_at: '2026-12-15T14:00:00.000Z', status: 'no_show' }),
      lesson('ahead', { starts_at: '2026-12-19T14:00:00.000Z', status: 'completed' }),
    ];
    expect(lastHeldOf(lessons, STUDENT, NOW)?.id).toBe('late');
    expect(lastHeldOf([], STUDENT, NOW)).toBeNull();
    expect(lastHeldOf(undefined, STUDENT, NOW)).toBeNull();
    expect(lastHeldOf(lessons, STUDENT, undefined)).toBeNull();
  });
});

describe('lessonStarted: move and cancel close at the start', () => {
  const window = (startsAt: string) => ({
    next: {
      ...{ lesson_id: 'l1', starts_at: startsAt, ends_at: '2026-12-18T10:45:00.000Z' },
      ...{ opens_at: startsAt, closes_at: '2026-12-18T10:45:00.000Z', state: 'open' as const },
    },
    server_now: '2026-12-18T09:59:59.000Z',
  });
  it('before starts_at: open; at starts_at on the server clock plus the time shown: started', () => {
    const w = window('2026-12-18T10:00:00.000Z');
    expect(lessonStarted(w, 999)).toBe(false);
    expect(lessonStarted(w, 1000)).toBe(true);
  });

  it('no lesson or no read: nothing has started', () => {
    expect(lessonStarted(undefined, 0)).toBe(false);
    expect(lessonStarted({ next: null, server_now: NOW }, 0)).toBe(false);
  });
});

describe('materialLessons: where the materials go', () => {
  const next = { lesson_id: 'n1', starts_at: '2026-12-20T14:00:00.000Z' };
  const held = lesson('h1', { starts_at: '2026-12-10T14:00:00.000Z', status: 'completed' });
  it('the next lesson first (the default), then the last held one', () => {
    expect(materialLessons(next, held)).toEqual([
      { kind: 'next', lessonId: 'n1', startsAt: next.starts_at },
      { kind: 'last', lessonId: 'h1', startsAt: held.starts_at },
    ]);
  });

  it('the pick holds while offered, else the first offered; none offered: null', () => {
    const both = materialLessons(next, held);
    expect(pickedMaterial(both, 'last')?.lessonId).toBe('h1');
    expect(pickedMaterial(materialLessons(next, null), 'last')?.lessonId).toBe('n1');
    expect(pickedMaterial([], 'next')).toBeNull();
  });

  it('either alone, or none', () => {
    expect(materialLessons(null, held).map((o) => o.kind)).toEqual(['last']);
    expect(materialLessons(next, null).map((o) => o.kind)).toEqual(['next']);
    expect(materialLessons(null, null)).toEqual([]);
  });
});

describe('teacherPanelLessonsQueryOptions', () => {
  const call = async () => [];
  it('waits for the server clock, then reads her lessons around that day', () => {
    expect(teacherPanelLessonsQueryOptions(call, undefined).enabled).toBe(false);
    const ready = teacherPanelLessonsQueryOptions(call, NOW);
    expect(ready.enabled).toBe(true);
    expect(JSON.stringify(ready.queryKey)).toContain('2026-11-18T00:00:00.000Z');
  });
});
