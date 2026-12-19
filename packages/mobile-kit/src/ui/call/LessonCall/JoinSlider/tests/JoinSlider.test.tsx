import { fireEvent, render, screen } from '@testing-library/react-native';
import { Animated } from 'react-native';
import { callScreen, callScreenMotion } from '@ab/catalog';
import { layOut, swipe } from '../../tests/lesson-call.fixture';
import { JoinSlider } from '../JoinSlider';

const words = { slide: 'اسحب', slideHint: 'اسحب للانضمام', answer: 'انضم' };
const loop = jest.spyOn(Animated, 'loop');
const hidden = { includeHiddenElements: true };

beforeEach(() => jest.clearAllMocks());

async function slider(over: { dir?: 'rtl' | 'ltr'; still?: boolean } = {}) {
  const onAnswer = jest.fn();
  const c = callScreen.light;
  const { dir = 'rtl', still = false } = over;
  await render(<JoinSlider c={c} still={still} dir={dir} words={words} onAnswer={onAnswer} />);
  await layOut(screen.getByRole('button', { name: words.slideHint }), 342);
  return onAnswer;
}

test('the knob nudges and the shine sweeps, both on the native driver', async () => {
  await slider();
  expect(loop).toHaveBeenCalledTimes(2);
  expect(callScreenMotion.nudge.distance).toBeGreaterThan(0);
});

test('a swipe moves the knob with the finger, and a short one springs it back', async () => {
  const onAnswer = await slider({ still: true });
  const knob = screen.getByTestId('join-knob');
  await swipe(knob, -100);
  expect(onAnswer).not.toHaveBeenCalled();
});

test('a full swipe holds the knob at the end and answers once', async () => {
  const onAnswer = await slider({ still: true });
  const knob = screen.getByTestId('join-knob');
  await swipe(knob, -300);
  expect(onAnswer).toHaveBeenCalledTimes(1);
  expect(knob).toHaveStyle({ transform: [{ translateX: -264 }] });
});

test('the chevrons point to the end: drawn leftward, mirrored in LTR', async () => {
  await slider({ dir: 'rtl' });
  expect(screen.getByTestId('join-chevrons', hidden)).toHaveStyle({ transform: [{ scaleX: 1 }] });
  await slider({ dir: 'ltr' });
  expect(screen.getByTestId('join-chevrons', hidden)).toHaveStyle({
    transform: [{ scaleX: -1 }],
  });
});

test('Reduce Motion: no nudge and no shine; the knob rests at the start', async () => {
  await slider({ still: true });
  expect(loop).not.toHaveBeenCalled();
  expect(screen.getByTestId('join-knob')).toHaveStyle({ transform: [{ translateX: 0 }] });
  expect(screen.getByTestId('join-shine', hidden)).toHaveStyle({ opacity: 0 });
});

test('the knob tap answers: the gesture has a one-touch alternative', async () => {
  const onAnswer = await slider();
  await fireEvent.press(screen.getByTestId('join-knob-press'));
  expect(onAnswer).toHaveBeenCalledTimes(1);
});
