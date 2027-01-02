import { act, renderHook } from '@testing-library/react-native';
import { queryWrapper } from '@ab/mobile-kit/testing';
import { createTestQueryClient } from '@/test/query';
import { lesson } from '@/today/testing/fixtures';
import type { MonthPaneProps } from './MonthPane.types';
import { useMonthPane } from './use-month-pane';

const ONE = lesson({ id: 'l1' });
type Props = MonthPaneProps<typeof ONE>;
const draw = (over: Partial<Props> = {}) => {
  const props: Props = {
    ...{ lessons: [ONE], date: '2026-10-01', today: '2026-10-02', tz: 'Asia/Riyadh' },
    ...{ teacher: () => 'أبرار', onDay: jest.fn(), refreshing: false, onRefresh: jest.fn() },
    ...over,
  };
  return renderHook(() => useMonthPane(props), { wrapper: queryWrapper(createTestQueryClient()) });
};
const dayOf = (weeks: ReturnType<typeof useMonthPane<typeof ONE>>['weeks'], date: string) =>
  weeks.flat().find((cell) => cell.date === date);

test('a lesson stands on its day, and its spoken name carries the viewer’s own word', async () => {
  const word = () => ({ label: 'بقي تقرير: يوسف', tone: 'act', glyph: 'half' }) as const;
  const { result } = await draw({ word });
  expect(dayOf(result.current.weeks, '2026-10-01')?.total).toBe(1);
  expect(result.current.text.spoken(ONE)).toContain('بقي تقرير: يوسف');
  expect(result.current.day('2026-10-02').today).toBe(true);
  expect(result.current.note).toBeNull();
});

test('a month without lessons shows its note, but not while the next one loads', async () => {
  const empty = { lessons: [], emptyNote: 'لا حلقات' };
  expect((await draw(empty)).result.current.note).toBe('لا حلقات');
  expect((await draw({ ...empty, updating: true })).result.current.note).toBeNull();
});

test('a day holds as many lines as the cells were measured to hold', async () => {
  const many = ['a', 'b', 'c', 'd', 'e'].map((id) => lesson({ id }));
  const { result } = await draw({ lessons: many });
  const shown = () => JSON.stringify(dayOf(result.current.weeks, '2026-10-01')).length;
  const before = shown();
  await act(async () => result.current.setRows(1));
  expect(shown()).toBeLessThan(before);
});
