import type { CallButtonState } from '@ab/client-core';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import { LessonCallButton } from '../LessonCallButton';
import { LessonCallButtonShowcase } from '../LessonCallButton.showcase';

const w = t.lessonLive.call;
const LESSON = 'a1111111-1111-4111-8111-111111111111';
const draw = async (state: CallButtonState, busy = false) => {
  const onCall = jest.fn();
  await render(<LessonCallButton state={state} tz="Asia/Riyadh" onCall={onCall} busy={busy} />);
  return onCall;
};
const button = () => screen.getByRole('button', { name: new RegExp(w.call) });

test('inside the window it opens the lesson room', async () => {
  const onCall = await draw({ kind: 'enabled', lessonId: LESSON, endsAt: '2026-12-18T14:45:00Z' });
  await fireEvent.press(button());
  expect(onCall).toHaveBeenCalledWith(LESSON);
});

test('before the window it is disabled and names the next lesson time in the viewer zone', async () => {
  const onCall = await draw({
    ...{ kind: 'disabled', reason: 'before_window', lessonId: LESSON },
    ...{ startsAt: '2026-12-18T14:00:00.000Z', opensAt: '2026-12-18T13:45:00.000Z' },
  });
  expect(button()).toBeDisabled();
  expect(screen.getByText(/17:00|5:00/)).toBeOnTheScreen();
  expect(button().props.accessibilityHint).toMatch(/17:00|5:00/);
  await fireEvent.press(button());
  expect(onCall).not.toHaveBeenCalled();
});

test('with no lesson ahead it says so; a join on its way waits', async () => {
  await draw({ kind: 'disabled', reason: 'no_lesson' });
  expect(screen.getByText(w.noLesson)).toBeOnTheScreen();
  await draw({ kind: 'enabled', lessonId: LESSON, endsAt: '2026-12-18T14:45:00Z' }, true);
  expect(screen.getAllByRole('button', { name: new RegExp(w.call) }).at(-1)).toBeDisabled();
});

test('the showcase: open, before, none, loading and an LTR row', async () => {
  await render(<LessonCallButtonShowcase />);
  expect(screen.getAllByTestId('lesson-call')).toHaveLength(5);
  expect(screen.getByTestId('showcase-ltr')).toHaveStyle({ direction: 'ltr' });
});
