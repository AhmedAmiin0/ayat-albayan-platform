import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { ReadWait } from '@/core/ui/feedback/ReadWait';

const off = 'the part is off';
const missing = 'it is gone';

test('loading: cards while it reads, and the word once for a screen reader', async () => {
  await render(<ReadWait state="loading" off={off} onRetry={jest.fn()} />);
  expect(screen.getAllByTestId('skeleton-card', { includeHiddenElements: true })).not.toHaveLength(
    0,
  );
  expect(screen.getByLabelText(t.common.loading)).toBeTruthy();
});

test('failed: says so and asks again on a press', async () => {
  const onRetry = jest.fn();
  await render(<ReadWait state="failed" off={off} onRetry={onRetry} />);
  expect(screen.getByText(t.common.loadFailed)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: t.mobile.retry }));
  expect(onRetry).toHaveBeenCalledTimes(1);
});

test.each([
  ['off', off],
  ['missing', missing],
] as const)('%s: its own words, and nothing to press', async (state, words) => {
  await render(<ReadWait state={state} off={off} missing={missing} onRetry={jest.fn()} />);
  expect(screen.getByText(words)).toBeTruthy();
  expect(screen.queryByRole('button')).toBeNull();
});

test('missing without words of its own says the page is off', async () => {
  await render(<ReadWait state="missing" off={off} onRetry={jest.fn()} />);
  expect(screen.getByText(off)).toBeTruthy();
});
