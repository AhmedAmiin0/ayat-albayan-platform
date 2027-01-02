import { render, screen } from '@testing-library/react';
import { CLOCK_STORAGE_KEY } from '@ab/time';
import { afterEach, describe, expect, it } from 'vitest';
import { ApiError, opensAtText, t } from '@ab/web-kit';
import { StudentLessonPanel } from './StudentLessonPanel';

const OPENS = '2026-10-03T15:45:00.000Z';
const lesson = {
  starts_at: '2026-10-03T16:00:00.000Z',
  ends_at: '2026-10-03T17:00:00.000Z',
  teacher_name: null,
  window: { opens_at: OPENS, closes_at: '2026-10-03T19:00:00.000Z' },
} as unknown as Parameters<typeof StudentLessonPanel>[0]['lesson'];
const refused = new ApiError(403, { code: 'join_not_open_yet', opens_at: OPENS });

afterEach(() => localStorage.removeItem(CLOCK_STORAGE_KEY));

describe('StudentLessonPanel: «تفتح الساعة …» on the web', () => {
  it('the waiting line and the refusal read 12 h even with a saved 24 h choice', () => {
    localStorage.setItem(CLOCK_STORAGE_KEY, '24');
    const props = {
      ...{ firstName: 'سلمى', keptName: '', pending: false },
      ...{ error: refused, onJoin: () => undefined },
    };
    render(
      <StudentLessonPanel lesson={lesson} now={new Date('2026-10-03T15:00:00.000Z')} {...props} />,
    );
    expect(screen.getByRole('alert').textContent).toBe(opensAtText(OPENS, '12', new Date(OPENS)));
    expect(document.body.textContent).toContain(opensAtText(OPENS, '12', new Date(OPENS)));
    expect(document.body.textContent).not.toContain(opensAtText(OPENS, '24', new Date(OPENS)));
  });
});

const EDGES = { opens_at: OPENS, closes_at: lesson.ends_at };
const outside = new ApiError(403, { code: 'outside_lesson_window', ...EDGES });
const P = t.studentLink.page;

function show(now: string, error: unknown = null) {
  const rest = { firstName: 'سلمى', keptName: '', pending: false, onJoin: () => undefined };
  render(<StudentLessonPanel lesson={lesson} now={new Date(now)} error={error} {...rest} />);
}
const enter = () => screen.getByRole<HTMLButtonElement>('button', { name: P.enter });

describe('StudentLessonPanel: what a refused join means by now', () => {
  it('after the end: the lesson is over, never an opening time of the past', () => {
    show('2026-10-03T17:05:00.000Z', outside);
    expect(screen.getByRole('alert').textContent).toBe(t.classroom.closedHint);
    expect(enter().disabled).toBe(false);
  });

  it('refused early and open by now: the old line is gone, the button is on', () => {
    show('2026-10-03T15:45:00.000Z', outside);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(enter().disabled).toBe(false);
  });

  it('another refusal keeps its own line', () => {
    show('2026-10-03T16:05:00.000Z', new ApiError(410, { code: 'lesson_ended' }));
    expect(screen.getByRole('alert').textContent).toBe(t.classroom.error.lesson_ended);
  });

  it('a lesson of another day: the waiting line names the day', () => {
    show('2026-10-01T12:00:00.000Z');
    const line = opensAtText(OPENS, '12', new Date('2026-10-01T12:00:00.000Z'));
    expect(line).toContain('3 أكتوبر');
    expect(screen.getByRole('status').textContent).toBe(`${line} · ${P.autoHint}`);
  });
});
