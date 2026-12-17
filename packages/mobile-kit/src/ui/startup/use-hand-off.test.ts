import { act, renderHook } from '@testing-library/react-native';
import { Animated } from 'react-native';
import { motion } from '../../theme';
import { useHandOff } from './use-hand-off';

// The startup cover fades out once the app is ready, and comes back when it is not ready again.
jest.useFakeTimers();
const timing = jest.spyOn(Animated, 'timing');
const advance = (ms: number) => act(async () => jest.advanceTimersByTime(ms));
const durations = () => timing.mock.calls.map(([, config]) => config.duration);

beforeEach(() => timing.mockClear());

async function mount(props: { ready: boolean; still: boolean }) {
  return renderHook((p: { ready: boolean; still: boolean }) => useHandOff(p), {
    initialProps: props,
  });
}

test('not ready: the cover stays and nothing fades', async () => {
  const { result } = await mount({ ready: false, still: false });
  await advance(1000);
  expect(result.current.gone).toBe(false);
  expect(timing).not.toHaveBeenCalled();
});

test('ready: the cover fades over the hand-off and is gone after it', async () => {
  const { result } = await mount({ ready: true, still: false });
  expect(durations()).toEqual([280]);
  await advance(300);
  expect(result.current.gone).toBe(true);
});

test('Reduce Motion: the fade takes the fast step', async () => {
  await mount({ ready: true, still: true });
  expect(durations()).toEqual([motion.fast]);
});

test('not ready again mid-fade: the cover is opaque at once', async () => {
  const { result, rerender } = await mount({ ready: true, still: false });
  const setValue = jest.spyOn(result.current.opacity, 'setValue');
  await advance(100);
  await rerender({ ready: false, still: false });
  expect(setValue).toHaveBeenCalledWith(1);
});
