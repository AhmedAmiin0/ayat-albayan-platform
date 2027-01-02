import type { CourseCardView } from '@ab/shared';
import { screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { CardBox } from './CardBox';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const c = t.courseCard;
const DAYS = [{ weekday: 0, startTimeLocal: '18:30' }];
const COURSE = { teacherName: 'فاطمة', days: DAYS, tz: 'Asia/Riyadh' };
const card = (toBook: number | null): CourseCardView => ({
  ...{ subscriptionId: 'sub-1', package: null, course: null },
  shared: { toBook, courses: [COURSE] },
  upcoming: [{ id: 'l1', startsAt: '2026-11-18T14:00:00Z', status: 'scheduled' }],
});

test('a shared course: days, teacher, coming lessons and the 2 without a date', async () => {
  await renderWithQuery(<CardBox card={card(2)} />);
  expect(screen.getByText(c.shared.replace('{teacher}', 'فاطمة'))).toBeTruthy();
  expect(screen.getByText(new RegExp(t.enums.weekday['0']))).toBeTruthy();
  expect(screen.getByText(c.unbooked.two)).toBeTruthy();
  expect(screen.getByText(c.upcoming)).toBeTruthy();
  expect(screen.queryByText(c.noCourse)).toBeNull();
});

test('nothing left to book: never «not booked yet»; a free place: the package is not booked', async () => {
  const { rerender } = await renderWithQuery(<CardBox card={card(0)} />);
  expect(screen.getByText(c.unbooked.zero)).toBeTruthy();
  expect(screen.queryByText(c.noCourse)).toBeNull();
  await rerender(<CardBox card={card(null)} />);
  expect(screen.getByText(c.noCourse)).toBeTruthy();
});
