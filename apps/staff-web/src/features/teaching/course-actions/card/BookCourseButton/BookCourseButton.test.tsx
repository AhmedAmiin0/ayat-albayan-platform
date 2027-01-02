import type { CourseCardView } from '@ab/shared';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { BookCourseButton } from './BookCourseButton';

const perms = vi.hoisted(() => ({ list: [] as string[] }));
vi.mock('@/features/people/auth', async (orig) => ({
  ...(await orig<object>()),
  usePermissions: () => ({ permissions: perms.list, can: (p: string) => perms.list.includes(p) }),
}));
vi.mock('@/features/sales/sales-money', () => ({
  SalesCourseDialog: (p: { studentId: string; mode: string }) => (
    <p role="dialog">{`${p.studentId} ${p.mode}`}</p>
  ),
}));

const ACTIVE = {
  ...{ status: 'active' as const, lessonsTotal: 8, used: 0, left: 8, paid: 1, owed: 1 },
  ...{ currency: 'SAR', projectedEndAt: null },
};
const PACKAGE: CourseCardView = {
  subscriptionId: 'sub1',
  package: ACTIVE,
  course: null,
  upcoming: [],
};
const COURSE = {
  teacherName: 'مريم',
  days: [{ weekday: 0, startTimeLocal: '17:00' }],
  tz: 'Asia/Riyadh',
  endsOn: '2026-12-02',
  lastAt: null,
  lessonsTotal: 8,
  unbooked: 0,
};
const book = () => screen.queryByRole('button', { name: t.booking.bookCourseDays });

describe('«احجز أيام الحلقات الآن» on the course card (R-ASST-01, R-SCH-06)', () => {
  beforeEach(() => {
    perms.list = ['booking.write'];
  });

  it('a package with no course: the button opens the admin’s course dialog', () => {
    render(<BookCourseButton studentId="s1" card={PACKAGE} tree="admin" />);
    const button = book();
    expect(button).toBeTruthy();
    if (!button) throw new Error('no button');
    fireEvent.click(button);
    expect(screen.getByRole('dialog').textContent).toBe('s1 admin');
  });

  it('not without booking.write, nor on an assistant’s card', () => {
    perms.list = [];
    const { rerender } = render(<BookCourseButton studentId="s1" card={PACKAGE} tree="admin" />);
    expect(book()).toBeNull();
    perms.list = ['booking.write'];
    rerender(<BookCourseButton studentId="s1" card={PACKAGE} tree="sales" />);
    expect(book()).toBeNull();
  });

  it('not for an unpaid package nor one with no lesson left', () => {
    const unpaid = { ...PACKAGE, package: { ...ACTIVE, status: 'unpaid' as const } };
    const { rerender } = render(<BookCourseButton studentId="s1" card={unpaid} tree="admin" />);
    expect(book()).toBeNull();
    const used = { ...PACKAGE, package: { ...ACTIVE, left: 0 } };
    rerender(<BookCourseButton studentId="s1" card={used} tree="admin" />);
    expect(book()).toBeNull();
  });

  it('a student on a shared course: only while a lesson has no date', () => {
    const on = (toBook: number) => ({ ...PACKAGE, shared: { toBook, courses: [] } });
    const { rerender } = render(<BookCourseButton studentId="s1" card={on(2)} tree="admin" />);
    expect(book()).toBeTruthy();
    rerender(<BookCourseButton studentId="s1" card={on(0)} tree="admin" />);
    expect(book()).toBeNull();
  });

  it('not once a course is booked, nor without a package, nor while the card loads', () => {
    const { rerender } = render(
      <BookCourseButton studentId="s1" card={{ ...PACKAGE, course: COURSE }} tree="admin" />,
    );
    expect(book()).toBeNull();
    rerender(
      <BookCourseButton studentId="s1" card={{ ...PACKAGE, package: null }} tree="admin" />,
    );
    expect(book()).toBeNull();
    rerender(<BookCourseButton studentId="s1" card={undefined} tree="admin" />);
    expect(book()).toBeNull();
  });
});
