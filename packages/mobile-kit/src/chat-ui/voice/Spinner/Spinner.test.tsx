import { act, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { Spinner } from './Spinner';

const HIDDEN = { includeHiddenElements: true };

const reduceMotion = jest.mocked(AccessibilityInfo.isReduceMotionEnabled);

async function show(size?: number) {
  await render(<Spinner color="black" {...(size === undefined ? {} : { size })} />);
  await act(() => Promise.resolve());
  return screen.getByTestId('media-spinner', HIDDEN);
}

test('a small turning ring, hidden from screen readers', async () => {
  reduceMotion.mockResolvedValue(false);
  const ring = await show();
  expect(ring.props.style).toBeUndefined();
  expect(ring.props.size).toBe('small');
  expect(ring.props.accessibilityElementsHidden).toBe(true);
});

test('from 32 pt the turning ring is the large one', async () => {
  reduceMotion.mockResolvedValue(false);
  expect((await show(32)).props.size).toBe('large');
});

test('Reduce Motion: a still ring of the given size, hidden from screen readers', async () => {
  reduceMotion.mockResolvedValue(true);
  const ring = await show(30);
  expect(ring.props.size).toBeUndefined();
  expect(ring.props.style).toMatchObject({ width: 30, height: 30, borderRadius: 15 });
  expect(ring.props.importantForAccessibility).toBe('no');
});
