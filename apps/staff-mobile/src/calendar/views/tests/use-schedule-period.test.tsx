import { createScheduleView } from '@ab/client-core';
import { act, renderHook } from '@testing-library/react-native';
import { asyncStateStorage } from '@/core/lib/storage/state-storage.async.adapter';
import { useSchedulePeriod } from '@/calendar/views/use-schedule-period';

const store = createScheduleView(asyncStateStorage, 'ab.schedule.test');

test('switching the period keeps the picked day; the period is remembered', async () => {
  const { result } = await renderHook(() => useSchedulePeriod(store, { today: '2026-10-01' }));
  expect(result.current.period).toBe('day');
  await act(() => result.current.setDate('2026-10-15'));
  await act(() => result.current.setPeriod('month'));
  expect(result.current).toMatchObject({ period: 'month', date: '2026-10-15' });
  expect(store.getState().period).toBe('month');
});

test('a day given by the route opens there', async () => {
  const { result } = await renderHook(() =>
    useSchedulePeriod(store, { today: '2026-10-01', initial: '2026-10-03' }),
  );
  expect(result.current.date).toBe('2026-10-03');
});
