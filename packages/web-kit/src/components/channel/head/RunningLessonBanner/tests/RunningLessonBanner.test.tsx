import { fireEvent, render, screen } from '@testing-library/react';
import { counted } from '@ab/core';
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
    expect(banner.textContent).toContain(counted(w.elapsed, 13));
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

  it('minutes take the Arabic count forms: 3 to 10 read in the few form', () => {
    draw({ at: { serverNow: '2026-12-18T14:05:00.000Z', elapsedMs: 0 } });
    expect(screen.getByRole('region', { name: w.running }).textContent).toContain(
      w.elapsed.few.replace('{n}', '5'),
    );
  });

  it('past ends_at: time is up and the way in stays (the server decides a join back)', () => {
    const late = { serverNow: '2026-12-18T14:45:00.001Z', elapsedMs: 0 };
    const onJoin = draw({ at: late });
    expect(screen.getByRole('region', { name: w.running }).textContent).toContain(w.timeUp);
    fireEvent.click(screen.getByRole('button', { name: w.join }));
    expect(onJoin).toHaveBeenCalledWith(LESSON.lesson_id);
  });

  it('past ends_at with a join back refused (can_join false): no way in at all', () => {
    const late = { serverNow: '2026-12-18T14:50:00.000Z', elapsedMs: 0 };
    draw({ lesson: { ...LESSON, can_join: false }, at: late });
    expect(screen.getByRole('region', { name: w.running }).textContent).toContain(w.timeUp);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('at ends_at exactly the way in is still offered', () => {
    draw({ at: { serverNow: '2026-12-18T14:45:00.000Z', elapsedMs: 0 } });
    expect(screen.getByRole('button', { name: w.join })).toBeTruthy();
  });

  it('a list row names the student', () => {
    draw({ name: 'سهيلة' });
    expect(
      screen.getByRole('region', { name: w.runningWith.replace('{name}', 'سهيلة') }),
    ).toBeTruthy();
  });
});
