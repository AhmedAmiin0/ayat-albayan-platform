import { fireEvent, render, screen } from '@testing-library/react-native';
import ar from '@ab/shared/i18n/ar.json';
import en from '@ab/shared/i18n/en.json';
import { callScreenSize } from '@ab/catalog';
import { LessonCall } from '../LessonCall';
import { aLessonCall, layOut, swipe } from './lesson-call.fixture';

// A 342 pt track (390 less the 24 pt sides): the knob travels 342 - 64 - 2 × 6 - 2 = 264 pt.
const TRACK = 342;
const FULL = 264;

async function show(locale: 'ar' | 'en' = 'ar') {
  const props = aLessonCall({ locale });
  await render(<LessonCall {...props} />);
  const words = locale === 'ar' ? ar.lessonCall : en.lessonCall;
  await layOut(screen.getByRole('button', { name: words.slideHint }), TRACK);
  return props;
}

test('Arabic: a full swipe toward the end (leftward) answers', async () => {
  const { onAnswer } = await show('ar');
  await swipe(screen.getByTestId('join-knob'), -FULL);
  expect(onAnswer).toHaveBeenCalledTimes(1);
});

test('a short swipe, or one toward the start, does not answer', async () => {
  const { onAnswer } = await show('ar');
  await swipe(screen.getByTestId('join-knob'), -60);
  await swipe(screen.getByTestId('join-knob'), FULL);
  expect(onAnswer).not.toHaveBeenCalled();
});

test('English: the end is on the right, so a full rightward swipe answers', async () => {
  const { onAnswer } = await show('en');
  await swipe(screen.getByTestId('join-knob'), -FULL);
  expect(onAnswer).not.toHaveBeenCalled();
  await swipe(screen.getByTestId('join-knob'), FULL);
  expect(onAnswer).toHaveBeenCalledTimes(1);
});

test('a tap on the knob answers (the gesture alternative)', async () => {
  const { onAnswer } = await show();
  await fireEvent.press(screen.getByTestId('join-knob-press'));
  expect(onAnswer).toHaveBeenCalledTimes(1);
});

test('the accessibility action «activate» answers; another action does not', async () => {
  const { onAnswer } = await show();
  const slider = screen.getByRole('button', { name: ar.lessonCall.slideHint });
  expect(slider.props.accessibilityActions).toEqual([
    { name: 'activate', label: ar.lessonCall.answer },
  ]);
  await fireEvent(slider, 'accessibilityAction', { nativeEvent: { actionName: 'escape' } });
  expect(onAnswer).not.toHaveBeenCalled();
  await fireEvent(slider, 'accessibilityAction', { nativeEvent: { actionName: 'activate' } });
  expect(onAnswer).toHaveBeenCalledTimes(1);
});

test('the decline pill is a named button that declines', async () => {
  const { onDecline, onAnswer } = await show();
  const pill = screen.getByRole('button', { name: ar.lessonCall.declineLabel });
  expect(screen.getByText(ar.lessonCall.decline)).toBeOnTheScreen();
  await fireEvent.press(pill);
  expect(onDecline).toHaveBeenCalledTimes(1);
  expect(onAnswer).not.toHaveBeenCalled();
});

test('every target is at least 44 pt', async () => {
  await show();
  const touch = 44;
  expect(screen.getByRole('button', { name: ar.lessonCall.declineLabel })).toHaveStyle({
    minHeight: touch,
  });
  expect(screen.getByTestId('join-knob-press')).toHaveStyle({
    width: callScreenSize.knob,
    height: callScreenSize.knob,
  });
  expect(callScreenSize.knob).toBeGreaterThanOrEqual(touch);
  // A minimum, not a fixed height: large system text grows the pill instead of clipping it.
  expect(screen.getByRole('button', { name: ar.lessonCall.slideHint })).toHaveStyle({
    minHeight: callScreenSize.slider,
  });
});
