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
const card = (over: Partial<CourseCardView> = {}): CourseCardView => ({
  subscriptionId: 'sub-1',
  package: null,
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

test('a course already booked, no package, or the card not read: nothing to book', async () => {
  const { rerender } = await renderWithQuery(<BookCourseButton studentId="s1" card={booked} />);
  expect(screen.queryByRole('button', name)).toBeNull();
  await rerender(<BookCourseButton studentId="s1" card={card({ subscriptionId: null })} />);
  expect(screen.queryByRole('button', name)).toBeNull();
  await rerender(<BookCourseButton studentId="s1" card={undefined} />);
  expect(screen.queryByRole('button', name)).toBeNull();
});

test('staff who cannot book (no booking.write) see no button', async () => {
  await renderWithQuery(<BookCourseButton studentId="s1" card={card()} />, withoutBooking());
  expect(screen.queryByRole('button', name)).toBeNull();
});
