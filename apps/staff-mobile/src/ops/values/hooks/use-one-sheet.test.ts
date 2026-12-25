import { act, renderHook } from '@testing-library/react-native';
import { useOneSheet } from './use-one-sheet';

type Name = 'answers' | 'question' | null;

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

const pass = (ms: number) => act(async () => jest.advanceTimersByTime(ms));

async function opened(name: Name) {
  const hook = await renderHook(({ wanted }: { wanted: Name }) => useOneSheet(wanted), {
    initialProps: { wanted: name },
  });
  await pass(0);
  return hook;
}

test('the first sheet shows at once', async () => {
  const hook = await opened(null);
  expect(hook.result.current).toBeNull();
  await hook.rerender({ wanted: 'answers' });
  expect(hook.result.current).toBe('answers');
});

test('the next sheet waits until the one before has slid away', async () => {
  const hook = await opened('answers');
  await hook.rerender({ wanted: 'question' });
  expect(hook.result.current).toBeNull();
  await pass(349);
  expect(hook.result.current).toBeNull();
  await pass(1);
  expect(hook.result.current).toBe('question');
});

test('taken back within the wait, the sheet that is still up stays', async () => {
  const hook = await opened('answers');
  await hook.rerender({ wanted: 'question' });
  await pass(100);
  await hook.rerender({ wanted: 'answers' });
  expect(hook.result.current).toBe('answers');
  await pass(350);
  expect(hook.result.current).toBe('answers');
});

test('closed, nothing shows, and the next one opened is there at once', async () => {
  const hook = await opened('answers');
  await hook.rerender({ wanted: null });
  expect(hook.result.current).toBeNull();
  await pass(350);
  await hook.rerender({ wanted: 'question' });
  expect(hook.result.current).toBe('question');
});
