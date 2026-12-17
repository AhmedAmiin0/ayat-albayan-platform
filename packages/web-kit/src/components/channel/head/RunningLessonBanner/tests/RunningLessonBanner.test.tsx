import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { RunningLessonBanner } from '@ab/web-kit/components/channel/head/RunningLessonBanner';

const w = t.lessonLive;
const LESSON = {
  lesson_id: 'a1111111-1111-4111-8111-111111111111',
  started_at: '2026-12-18T14:00:00.000Z',
  ends_at: '2026-12-18T14:45:00.000Z',
  inside: false,
};
const draw = (more: object = {}) => {
  const onJoin = vi.fn();
  const at = { serverNow: '2026-12-18T14:12:00.000Z', elapsedMs: 60_000 };
  render(
    <RunningLessonBanner lesson={LESSON} at={at} tz="Asia/Riyadh" onJoin={onJoin} {...more} />,
  );
  return onJoin;
};

describe('the running lesson banner on the web', () => {
  it('says the lesson runs, its minutes from the server read and its end in the viewer zone', () => {
    draw();
    const banner = screen.getByRole('region', { name: w.running });
    expect(banner.textContent).toContain(w.elapsed.replace('{n}', '13'));
    expect(banner.textContent).toMatch(/5:45|٥:٤٥/);
  });

  it('join opens this lesson', () => {
    const onJoin = draw();
    fireEvent.click(screen.getByRole('button', { name: w.join }));
    expect(onJoin).toHaveBeenCalledWith(LESSON.lesson_id);
  });

  it('back in the room it offers the way back; a join on its way waits', () => {
    draw({ lesson: { ...LESSON, inside: true }, busy: true });
    expect(screen.getByRole('button', { name: w.back }).hasAttribute('disabled')).toBe(true);
  });

  it('a list row names the student', () => {
    draw({ name: 'سهيلة' });
    expect(
      screen.getByRole('region', { name: w.runningWith.replace('{name}', 'سهيلة') }),
    ).toBeTruthy();
  });
});
