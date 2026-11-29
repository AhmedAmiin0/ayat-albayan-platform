import type { QueryClient } from '@tanstack/react-query';
import { fireEvent, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { TreeBaseProvider } from '@/core/nav/tree-base';
import { renderWithQuery } from '@/test/query';
import { SLOTS } from '@/teaching/reschedule/fixtures';
import { scheduleLesson, teacher } from '@/sales/sales/testing/fixtures';
import { SalesScheduleScreen } from '@/sales/sales/screens/SalesScheduleScreen';

export const NOW = new Date('2026-10-01T13:20:00Z');

export const MINE = scheduleLesson({
  id: 'l2',
  starts_at: '2026-10-01T15:00:00.000Z',
  ends_at: '2026-10-01T15:45:00.000Z',
  status: 'scheduled',
  students: [{ id: 'st3', code: 'AB-0200', name: 'سلمى', mine: true }],
});
const OTHERS = scheduleLesson({
  id: 'l3',
  starts_at: '2026-10-01T16:00:00.000Z',
  ends_at: '2026-10-01T16:45:00.000Z',
});

/** The confirming academy's reads: the teachers, the slots, the day with both lessons. */
export function flowRead(path: string) {
  if (path === '/sales/teachers') return [teacher()];
  return path.startsWith('/sales/booking/slots')
    ? SLOTS
    : { date: '2026-10-01', lessons: [MINE, OTHERS] };
}

const student = (name: string) => [{ id: `s-${name}`, code: 'AB-0300', name, mine: true }];
export const LATER = scheduleLesson({
  id: 'l2',
  starts_at: '2026-10-01T15:00:00.000Z',
  ends_at: '2026-10-01T15:45:00.000Z',
  status: 'scheduled',
  students: student('سلمى'),
});
export const ENDED = {
  ...LATER,
  id: 'l0',
  starts_at: '2026-10-01T12:00:00.000Z',
  ends_at: '2026-10-01T12:45:00.000Z',
  students: student('ريم'),
};
export const HELD = { ...ENDED, id: 'l9', status: 'completed' as const, students: student('هند') };

// The sales tree (SalesTabs wraps its screens in TreeBaseProvider '/sales'), `who`'s lesson
// open.
export async function openSheet(who: string, client: QueryClient) {
  await renderWithQuery(
    <TreeBaseProvider value="/sales">
      <SalesScheduleScreen />
    </TreeBaseProvider>,
    client,
  );
  await fireEvent.press(
    await screen.findByRole('button', { name: t.lessons.sheet.openRow.replace('{names}', who) }),
  );
  await screen.findByRole('header', { name: who });
}
