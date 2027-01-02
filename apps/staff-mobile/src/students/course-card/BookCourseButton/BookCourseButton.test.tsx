import type { CourseCardView } from '@ab/shared';
import { fireEvent, screen } from '@testing-library/react-native';
import { pathKey, t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { fullAccessMe } from '@/test/staff-me';
import { BookCourseButton } from '@/students/course-card/BookCourseButton';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ router: { push: (href: unknown) => mockPush(href) } }));

const DAYS = [{ weekday: 0, startTimeLocal: '18:30' }];
const course = { teacherName: 'فاطمة', days: DAYS, tz: 'Asia/Riyadh', endsOn: '2026-11-24' };
const PAID = { lessonsTotal: 8, used: 0, left: 8, paid: 1, owed: 1, currency: 'SAR' };
const ACTIVE = { ...PAID, status: 'active' as const, projectedEndAt: null };
const card = (over: Partial<CourseCardView> = {}): CourseCardView => ({
  subscriptionId: 'sub-1',
  package: ACTIVE,
  course: null,
  upcoming: [],
  ...over,
});
const booked = card({ course: { ...course, lastAt: null, lessonsTotal: 8, unbooked: 0 } });
const name = { name: t.booking.bookCourseDays };

/** Signed in holding every key but booking.write. */
function withoutBooking() {
  const client = createTestQueryClient();
  const me = fullAccessMe();
  const permissions = me.permissions.filter((key) => key !== 'booking.write');
  client.setQueryData(pathKey('/auth/me'), { ...me, permissions });
  return client;
}

beforeEach(() => jest.clearAllMocks());

test('a package with no course: «احجز أيام الحلقات الآن» opens the course wizard', async () => {
  await renderWithQuery(<BookCourseButton studentId="s1" card={card()} />);
  await fireEvent.press(await screen.findByRole('button', name));
  expect(mockPush).toHaveBeenCalledWith({
    pathname: '/inbox/sales-course',
    params: { studentId: 's1' },
  });
});

test('booked, no package, not paid, no lesson left or not read: nothing to book', async () => {
  const { rerender } = await renderWithQuery(<BookCourseButton studentId="s1" card={booked} />);
  expect(screen.queryByRole('button', name)).toBeNull();
  await rerender(<BookCourseButton studentId="s1" card={card({ package: null })} />);
  expect(screen.queryByRole('button', name)).toBeNull();
  const unpaid = card({ package: { ...ACTIVE, status: 'unpaid' } });
  await rerender(<BookCourseButton studentId="s1" card={unpaid} />);
  expect(screen.queryByRole('button', name)).toBeNull();
  await rerender(<BookCourseButton studentId="s1" card={card({ package: { ...ACTIVE, left: 0 } })} />);
  expect(screen.queryByRole('button', name)).toBeNull();
  await rerender(<BookCourseButton studentId="s1" card={undefined} />);
  expect(screen.queryByRole('button', name)).toBeNull();
});

test('staff who cannot book (no booking.write) see no button', async () => {
  await renderWithQuery(<BookCourseButton studentId="s1" card={card()} />, withoutBooking());
  expect(screen.queryByRole('button', name)).toBeNull();
});

test('a student on a shared course: only while a lesson has no date', async () => {
  const on = (toBook: number) => card({ shared: { toBook, courses: [] } });
  const { rerender } = await renderWithQuery(<BookCourseButton studentId="s1" card={on(2)} />);
  expect(await screen.findByRole('button', name)).toBeTruthy();
  await rerender(<BookCourseButton studentId="s1" card={on(0)} />);
  expect(screen.queryByRole('button', name)).toBeNull();
});
