import type { CourseCardView } from '@ab/shared';
import { screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { t } from '@ab/web-kit';
import { CardBody } from './CardBody';

const c = t.courseCard;
const COURSE = {
  teacherName: 'مريم',
  days: [{ weekday: 0, startTimeLocal: '17:00' }],
  tz: 'Asia/Riyadh',
};
const show = (toBook: number | null) => {
  const card: CourseCardView = {
    ...{ subscriptionId: 'sub1', package: null, course: null },
    shared: { toBook, courses: [COURSE] },
    upcoming: [{ id: 'l1', startsAt: '2026-11-18T14:00:00Z', status: 'scheduled' }],
  };
  renderWithClient(<CardBody studentId="s1" card={card} onDone={vi.fn()} />);
};

it('a shared course: its days, its teacher, the coming lessons and the 2 without a date', () => {
  show(2);
  expect(screen.getByText(c.shared.replace('{teacher}', 'مريم'))).toBeTruthy();
  expect(screen.getByText(new RegExp(t.enums.weekday[0]))).toBeTruthy();
  expect(screen.getByText(c.unbooked.two)).toBeTruthy();
  expect(screen.getByRole('region', { name: c.upcoming })).toBeTruthy();
  expect(screen.queryByText(c.noCourse)).toBeNull();
});

it('with nothing left to book the card never says «not booked yet»', () => {
  show(0);
  expect(screen.getByText(c.unbooked.zero)).toBeTruthy();
  expect(screen.queryByText(c.noCourse)).toBeNull();
});

it('a free place leaves the package unbooked', () => {
  show(null);
  expect(screen.getByText(c.noCourse)).toBeTruthy();
});
