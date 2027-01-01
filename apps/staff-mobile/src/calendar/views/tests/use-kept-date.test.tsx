import { renderHook } from '@testing-library/react-native';
import { useKeptDate } from '@/calendar/views/use-kept-date';

const draw = (first: { date: string; updating: boolean }) =>
  renderHook((p: { date: string; updating: boolean }) => useKeptDate(p.date, p.updating), {
    initialProps: first,
  });

test('a settled period draws its own day', async () => {
  const { result } = await draw({ date: '2026-12-03', updating: false });
  expect(result.current).toBe('2026-12-03');
});

test('while the next period loads the last one drawn stays; its answer moves it on', async () => {
  const { result, rerender } = await draw({ date: '2026-12-03', updating: false });
  await rerender({ date: '2026-12-10', updating: true });
  expect(result.current).toBe('2026-12-03');
  await rerender({ date: '2026-12-17', updating: true });
  expect(result.current).toBe('2026-12-03');
  await rerender({ date: '2026-12-17', updating: false });
  expect(result.current).toBe('2026-12-17');
});
