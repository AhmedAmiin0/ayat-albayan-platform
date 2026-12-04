import { act, renderHook } from '@testing-library/react-native';
import { Animated } from 'react-native';
import { useBarReveal } from './use-bar-reveal';

jest.useFakeTimers();
const timing = jest.spyOn(Animated, 'timing');
const CARD = 52;

interface Props {
  open: boolean;
  onClosed: () => void;
}

function mountOpening(first: () => void) {
  return renderHook(
    ({ open, onClosed }: Props) => useBarReveal({ open, content: CARD, still: false, onClosed }),
    { initialProps: { open: false, onClosed: first } },
  );
}

beforeEach(() => timing.mockClear());

test('the close calls the newest onClosed once, after the slide ends', async () => {
  const hook = await mountOpening(jest.fn());
  await hook.rerender({ open: true, onClosed: jest.fn() });
  await act(async () => jest.advanceTimersByTime(300));
  const older = jest.fn();
  const newest = jest.fn();
  await hook.rerender({ open: false, onClosed: older });
  await hook.rerender({ open: false, onClosed: newest });
  expect(newest).not.toHaveBeenCalled();
  await act(async () => jest.advanceTimersByTime(300));
  expect(older).not.toHaveBeenCalled();
  expect(newest).toHaveBeenCalledTimes(1);
});
