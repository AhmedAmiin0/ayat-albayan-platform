import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { COURSE_VIEW } from '@/features/sales/sales-money/course/course-fixture';
import { CourseBlocked } from './CourseBlocked';

describe('why the course cannot be booked here', () => {
  it('names the reason of the server', () => {
    render(<CourseBlocked view={{ ...COURSE_VIEW, blocked: 'course_exists' }} mode="sales" />);
    expect(screen.getByRole('status').textContent).toBe(t.booking.courseBlocked.course_exists);
  });

  it('tells staff who may act where to act', () => {
    render(<CourseBlocked view={{ ...COURSE_VIEW, blocked: 'course_exists' }} mode="admin" />);
    expect(screen.getByRole('status').textContent).toBe(t.booking.courseBlockedAdmin.course_exists);
  });

  it('asks for the package when there is none, and when nothing says why', () => {
    const { rerender } = render(
      <CourseBlocked view={{ ...COURSE_VIEW, subscription: null }} mode="sales" />,
    );
    const first = t.booking.courseBlocked.subscription_required;
    expect(screen.getByRole('status').textContent).toBe(first);
    rerender(<CourseBlocked view={COURSE_VIEW} mode="sales" />);
    expect(screen.getByRole('status').textContent).toBe(first);
  });
});
