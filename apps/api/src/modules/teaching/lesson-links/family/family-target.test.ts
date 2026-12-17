import { describe, expect, it } from 'vitest';
import { familyInClassroom, familyTarget } from './family-target';
import type { FamilyLesson, FamilyTargetContext } from './family-target.types';

const MEET = 'https://meet.google.com/abc-defg-hij';
const lesson = (over: Partial<FamilyLesson> = {}): FamilyLesson => ({
  starts_at: '2026-12-17T16:00:00.000Z',
  ends_at: '2026-12-17T16:30:00.000Z',
  status: 'scheduled',
  meeting_link: MEET,
  meeting_mode: 'static',
  ...over,
});
const at = (iso: string, over: Partial<FamilyTargetContext> = {}): FamilyTargetContext => ({
  auto: false,
  inApp: false,
  classroom: true,
  now: new Date(iso),
  ...over,
});
const OPEN = at('2026-12-17T16:05:00.000Z');
const PLATFORM = lesson({ meeting_mode: 'platform' });

describe('familyTarget: the window, decided on the server', () => {
  it('opens 15 minutes before the start: early one millisecond before, open on the edge', () => {
    expect(familyTarget(lesson(), at('2026-12-17T15:44:59.999Z')).state).toBe('early');
    expect(familyTarget(lesson(), at('2026-12-17T15:45:00.000Z')).state).toBe('open');
    expect(familyTarget(lesson(), OPEN).opens_at).toBe('2026-12-17T15:45:00.000Z');
  });

  it('stays open through the end instant, then ended', () => {
    expect(familyTarget(lesson(), at('2026-12-17T16:30:00.000Z')).state).toBe('open');
    expect(familyTarget(lesson(), at('2026-12-17T16:30:00.001Z')).state).toBe('ended');
  });

  it('a lesson cancelled by either side or moved is cancelled whatever the time', () => {
    const gone = ['cancelled_by_teacher', 'cancelled_by_admin', 'rescheduled'] as const;
    const states = gone.map((status) => familyTarget(lesson({ status }), OPEN).state);
    expect(states).toEqual(['cancelled', 'cancelled', 'cancelled']);
  });

  it('a lesson already marked held keeps its window', () => {
    expect(familyTarget(lesson({ status: 'completed' }), OPEN).state).toBe('open');
  });
});

describe('familyTarget: the way in', () => {
  it('a static lesson gives its stored Meet link', () => {
    expect(familyTarget(lesson(), OPEN)).toMatchObject({ way: 'link', link: MEET });
  });

  it('meetings in the app on, the classroom ready: our classroom, the Meet link its backup', () => {
    const t = familyTarget(PLATFORM, at(OPEN.now.toISOString(), { inApp: true }));
    expect(t).toMatchObject({ way: 'classroom', link: MEET });
  });

  it('the academy default makes a teacher without a mode a platform one', () => {
    const t = familyTarget(lesson({ meeting_mode: null }), { ...OPEN, auto: true, inApp: true });
    expect(t.way).toBe('classroom');
  });

  it('a platform lesson with the setting off keeps its stored Meet link', () => {
    expect(familyTarget(PLATFORM, OPEN)).toMatchObject({ way: 'link', link: MEET });
  });

  it('a platform lesson whose classroom is not ready falls back to the stored link', () => {
    const t = familyTarget(PLATFORM, { ...OPEN, inApp: true, classroom: false });
    expect(t).toMatchObject({ way: 'link', link: MEET });
  });

  it('a static lesson never goes to the classroom, even with the setting on', () => {
    expect(familyTarget(lesson(), { ...OPEN, inApp: true }).way).toBe('link');
  });

  it('credentials, odd schemes and blanks are refused: none', () => {
    const bad = ['https://u:p@evil.example/x', 'javascript:alert(1)', 'ftp://x.example', null];
    const ways = bad.map((meeting_link) => familyTarget(lesson({ meeting_link }), OPEN));
    expect(ways.map((t) => [t.way, t.link])).toEqual(bad.map(() => ['none', null]));
  });
});

describe('familyInClassroom: one rule for the join route and the portal cards', () => {
  const room = { meetingMode: 'platform', auto: false, inApp: true, classroom: true };
  it('a platform lesson with the family setting on and LiveKit ready', () => {
    expect(familyInClassroom(room)).toBe(true);
    expect(familyInClassroom({ ...room, meetingMode: null, auto: true })).toBe(true);
  });

  it.each([
    ['the family setting off', { inApp: false }],
    ['no LiveKit', { classroom: false }],
    ['a static teacher', { meetingMode: 'static', auto: true }],
    ['the academy default off', { meetingMode: null }],
  ])('%s: the stored link', (_name, over) => {
    expect(familyInClassroom({ ...room, ...over })).toBe(false);
  });
});
