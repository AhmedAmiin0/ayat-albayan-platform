import { render } from '@testing-library/react-native';
import { Animated } from 'react-native';
import { callScreenMotion } from '@ab/catalog';
import { LessonCall } from '../LessonCall';
import { aLessonCall } from './lesson-call.fixture';

const timing = jest.spyOn(Animated, 'timing');
const loop = jest.spyOn(Animated, 'loop');

beforeEach(() => jest.clearAllMocks());

test('with motion on, the loops run on the native driver at the approved timings', async () => {
  await render(<LessonCall {...aLessonCall()} />);
  expect(loop.mock.calls.length).toBeGreaterThanOrEqual(13);
  const durations = timing.mock.calls.map(([, config]) => config.duration);
  const { rosette, swing, pulse, nudge, shine } = callScreenMotion;
  [rosette.ms, swing.ms, pulse.ms, nudge.ms, shine.ms].forEach((ms) =>
    expect(durations).toContain(ms),
  );
  timing.mock.calls.forEach(([, config]) => expect(config.useNativeDriver).toBe(true));
});
