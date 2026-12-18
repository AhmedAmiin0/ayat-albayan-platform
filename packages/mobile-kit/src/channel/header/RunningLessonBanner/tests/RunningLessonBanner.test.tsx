import { counted } from '@ab/core';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import { RunningLessonBanner } from '../RunningLessonBanner';
import { RunningLessonBannerShowcase } from '../RunningLessonBanner.showcase';

const w = t.lessonLive;
const LESSON = {
  lesson_id: 'a1111111-1111-4111-8111-111111111111',
  started_at: '2026-12-18T14:00:00.000Z',
  ends_at: '2026-12-18T14:45:00.000Z',
  inside: false,
};
const AT = { serverNow: '2026-12-18T14:12:00.000Z', elapsedMs: 60_000 };
const draw = async (more: object = {}) => {
  const onJoin = jest.fn();
  await render(
    <RunningLessonBanner lesson={LESSON} at={AT} tz="Asia/Riyadh" onJoin={onJoin} {...more} />,
  );
  return onJoin;
};

test('says the lesson runs, its minutes and its end in the viewer zone, read as one line', async () => {
  await draw();
  const line = screen.getByLabelText(new RegExp(w.running));
  expect(line.props.accessibilityLabel).toContain(counted(w.elapsed, 13));
  expect(line.props.accessibilityLabel).toMatch(/17:45|5:45/);
});

test('join opens this lesson', async () => {
  const onJoin = await draw();
  await fireEvent.press(screen.getByText(w.join));
  expect(onJoin).toHaveBeenCalledWith(LESSON.lesson_id);
});

test('back in the room it offers the way back; a list row names the student', async () => {
  await draw({ lesson: { ...LESSON, inside: true }, name: 'سهيلة' });
  expect(screen.getByText(w.back)).toBeOnTheScreen();
  expect(screen.getByText(w.runningWith.replace('{name}', 'سهيلة'))).toBeOnTheScreen();
});

test('minutes take the Arabic count forms: 3 to 10 read in the few form', async () => {
  await draw({ at: { serverNow: '2026-12-18T14:05:00.000Z', elapsedMs: 0 } });
  const line = screen.getByLabelText(new RegExp(w.running));
  expect(line.props.accessibilityLabel).toContain(w.elapsed.few.replace('{n}', '5'));
});

test('past ends_at: time is up and the way in stays (the server decides a join back)', async () => {
  const late = { serverNow: '2026-12-18T14:45:00.001Z', elapsedMs: 0 };
  await draw({ at: late });
  expect(screen.getByLabelText(new RegExp(w.timeUp))).toBeOnTheScreen();
  expect(screen.getByText(w.join)).toBeOnTheScreen();
});

test('past ends_at with a join back refused (can_join false): no way in at all', async () => {
  const late = { serverNow: '2026-12-18T14:50:00.000Z', elapsedMs: 0 };
  await draw({ lesson: { ...LESSON, can_join: false }, at: late });
  expect(screen.getByLabelText(new RegExp(w.timeUp))).toBeOnTheScreen();
  expect(screen.queryByText(w.join)).toBeNull();
  expect(screen.queryByRole('button')).toBeNull();
});

test('at ends_at exactly the way in is still offered', async () => {
  await draw({ at: { serverNow: '2026-12-18T14:45:00.000Z', elapsedMs: 0 } });
  expect(screen.getByText(w.join)).toBeOnTheScreen();
});

test('the showcase: join, back, a named row, busy, time up, refused, and an LTR row', async () => {
  await render(<RunningLessonBannerShowcase />);
  expect(screen.getAllByTestId('running-lesson-banner')).toHaveLength(7);
  expect(screen.getByTestId('showcase-ltr')).toHaveStyle({ direction: 'ltr' });
});
