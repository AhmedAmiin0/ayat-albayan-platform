import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { ABRAR, JOUD, lesson } from '@/features/teaching/schedule/lesson/lesson-fixture';
import {
  detailTexts,
  teacherLine,
} from '@/features/teaching/schedule/lesson/LessonDetails/lesson-details';

const WINTER = '2026-11-05T15:00:00.000Z';
const SUMMER = '2026-10-22T15:00:00.000Z';
const clock = { cycle: '12', locale: 'ar', tz: 'Asia/Riyadh' } as const;
const row = (startsAt: string) => lesson({ starts_at: startsAt, students: [JOUD], teacher: ABRAR });

describe('teacherLine', () => {
  it('names the teacher clock only when it reads differently', () => {
    expect(teacherLine(row(SUMMER), clock)).toBeNull();
    expect(teacherLine(row(WINTER), clock)).toContain('5:00');
  });
});

describe('detailTexts', () => {
  it('marks the viewer time and has no make-up or clash lines by default', () => {
    const texts = detailTexts(row(WINTER), clock);
    expect(texts.when.endsWith(t.schedule.viewerTime)).toBe(true);
    expect(texts.missedText).toBeNull();
    expect(texts.conflictLines).toEqual([]);
  });

  it('dates the missed lesson of a make-up', () => {
    const makeup = { ...row(WINTER), makeup_of: { id: 'x', starts_at: SUMMER } };
    expect(detailTexts(makeup, clock).missedText).toContain('6:00');
  });
});
