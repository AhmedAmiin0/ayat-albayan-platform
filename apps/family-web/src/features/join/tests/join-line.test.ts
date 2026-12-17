import { lessonWhenAt } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { joinLine } from '@/features/join';

const CLOCK = { cycle: '12', locale: 'ar' } as const;
const target = (state: 'early' | 'open' | 'ended' | 'cancelled') => ({
  lesson_id: '22222222-2222-4222-8222-222222222222',
  student_id: '11111111-1111-4111-8111-111111111111',
  tz: 'Africa/Cairo',
  starts_at: '2026-12-17T16:00:00.000Z',
  ends_at: '2026-12-17T16:30:00.000Z',
  opens_at: '2026-12-17T15:45:00.000Z',
  state,
  url: null,
  server_now: '2026-12-17T15:00:00.000Z',
});

describe('joinLine: why a join target offers no link (docs/71 Part 3)', () => {
  it('early: the start on the student’s clock', () => {
    const when = lessonWhenAt(new Date('2026-12-17T16:00:00.000Z'), { ...CLOCK, tz: 'Africa/Cairo' });
    expect(joinLine(target('early'), CLOCK)).toBe(t.portal.joinLink.early.replace('{time}', when));
  });

  it('open with no link, ended and cancelled each say so', () => {
    expect(joinLine(target('open'), CLOCK)).toBe(t.portal.joinLink.noLink);
    expect(joinLine(target('ended'), CLOCK)).toBe(t.portal.closed);
    expect(joinLine(target('cancelled'), CLOCK)).toBe(t.portal.cancelled);
  });
});
