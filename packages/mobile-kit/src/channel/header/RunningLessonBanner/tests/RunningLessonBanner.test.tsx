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
  expect(line.props.accessibilityLabel).toContain(w.elapsed.replace('{n}', '13'));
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

test('the showcase: join, back, a named row, busy, and an LTR row', async () => {
  await render(<RunningLessonBannerShowcase />);
  expect(screen.getAllByTestId('running-lesson-banner')).toHaveLength(5);
  expect(screen.getByTestId('showcase-ltr')).toHaveStyle({ direction: 'ltr' });
});
