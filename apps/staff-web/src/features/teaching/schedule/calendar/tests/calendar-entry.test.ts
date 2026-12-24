import { describe, expect, it } from 'vitest';
import { lessonStatusText, t } from '@ab/web-kit';
import { lessonEntry } from '@/features/teaching/schedule/calendar';

const LESSON = {
  starts_at: '2026-10-04T14:00:00.000Z',
  status: 'scheduled' as const,
  students: [{ name: 'Student A' }, { name: 'Student C' }],
  teacher: 'Teacher B',
};

const entryWith = (required: boolean) =>
  lessonEntry<typeof LESSON>({
    words: lessonStatusText(required),
    clock: { cycle: '12', locale: 'ar' },
    tz: 'Africa/Cairo',
    teacher: (l) => l.teacher,
  });

describe('lessonEntry', () => {
  it('reads the start in the viewer zone, the students, the teacher and the status', () => {
    expect(entryWith(true)(LESSON)).toEqual({
      time: '5:00 م',
      title: 'Student A وStudent C',
      detail: 'Teacher B',
      status: { tone: 'act', glyph: 'hollow', label: t.enums.lessonStatus.scheduled },
    });
  });

  it('says upcoming, not needing confirmation, while no confirmation is required', () => {
    expect(entryWith(false)(LESSON).status).toEqual({
      tone: 'neutral',
      glyph: 'hollow',
      label: t.lessons.noConfirm.scheduled,
    });
  });
});
