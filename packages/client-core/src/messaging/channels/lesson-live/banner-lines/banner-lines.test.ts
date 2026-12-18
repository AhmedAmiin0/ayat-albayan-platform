import { describe, expect, it } from 'vitest';
import { runningBannerLines } from './banner-lines';

const words = {
  ...{ running: 'جارية', runningWith: 'جارية مع {name}', endsAt: 'تنتهي {time}' },
  ...{ timeUp: 'انتهى الوقت', join: 'انضم', back: 'عودة' },
  elapsed: { one: 'دقيقة', two: 'دقيقتان', few: '{n} دقائق', other: '{n} دقيقة' },
};
const LESSON = {
  lesson_id: 'a1111111-1111-4111-8111-111111111111',
  started_at: '2026-12-18T14:00:00.000Z',
  ends_at: '2026-12-18T14:45:00.000Z',
  inside: false,
};
const at = (serverNow: string) => ({ serverNow, elapsedMs: 0 });
const ctx = { words, endsText: '5:45' };

describe('runningBannerLines', () => {
  it('the title, the minutes in count forms and the end; join outside, back inside', () => {
    const lines = runningBannerLines(LESSON, at('2026-12-18T14:05:00.000Z'), ctx);
    expect(lines).toEqual({
      ...{ title: 'جارية', meta: '5 دقائق · تنتهي 5:45', label: 'جارية، 5 دقائق · تنتهي 5:45' },
      ...{ action: 'انضم', lessonId: LESSON.lesson_id },
    });
    const inside = runningBannerLines({ ...LESSON, inside: true }, at(LESSON.started_at), ctx);
    expect(inside.action).toBe('عودة');
  });

  it('a list row names the student', () => {
    const named = runningBannerLines(LESSON, at(LESSON.started_at), { ...ctx, name: 'سلمى' });
    expect(named.title).toBe('جارية مع سلمى');
  });

  it('past ends_at time is up and the way in stays: the server decides a join back', () => {
    expect(runningBannerLines(LESSON, at(LESSON.ends_at), ctx).action).toBe('انضم');
    const late = runningBannerLines(LESSON, at('2026-12-18T14:45:00.001Z'), ctx);
    expect([late.action, late.meta]).toEqual(['انضم', '45 دقيقة · انتهى الوقت']);
    const inside = runningBannerLines({ ...LESSON, inside: true }, at('2026-12-18T15:00:00Z'), ctx);
    expect(inside.action).toBe('عودة');
  });
});
