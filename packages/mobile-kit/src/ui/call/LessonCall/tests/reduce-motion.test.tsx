import { render, screen } from '@testing-library/react-native';
import { Animated } from 'react-native';
import ar from '@ab/shared/i18n/ar.json';
import { LessonCall } from '../LessonCall';
import { aLessonCall } from './lesson-call.fixture';

jest.mock('../../../primitives/use-a11y-pref', () => ({ useA11yPref: () => true }));

const loop = jest.spyOn(Animated, 'loop');
const hidden = { includeHiddenElements: true };

beforeEach(() => jest.clearAllMocks());

test('Reduce Motion: no loop starts, and the knob, lantern and rosette rest', async () => {
  await render(<LessonCall {...aLessonCall()} />);
  expect(loop).not.toHaveBeenCalled();
  expect(screen.getByTestId('call-lantern', hidden)).toHaveStyle({
    transform: [{ rotate: '0deg' }],
  });
  expect(screen.getByTestId('call-rosette', hidden)).toHaveStyle({
    transform: [{ rotate: '0deg' }],
  });
  expect(screen.getByTestId('join-knob')).toHaveStyle({ transform: [{ translateX: 0 }] });
});

test('Reduce Motion: every drawing and every line is still there', async () => {
  await render(<LessonCall {...aLessonCall()} />);
  const drawings = ['mihrab-arch', 'call-lantern', 'call-rosette', 'call-star-band'];
  drawings.forEach((id) => expect(screen.getByTestId(id, hidden)).toBeTruthy());
  expect(screen.getAllByTestId(/^call-sparkle-/, hidden)).toHaveLength(6);
  expect(screen.getAllByTestId(/^call-pulse-/, hidden)).toHaveLength(2);
  const lines = [ar.lessonCall.academy, ar.lessonCall.live, ar.lessonCall.slide];
  lines.forEach((line) => expect(screen.getByText(line)).toBeOnTheScreen());
});
