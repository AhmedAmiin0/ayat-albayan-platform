import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { configWrapper } from '@ab/web-kit/testing';
import { AttendanceStatus } from './AttendanceStatus';

const CLOSED = { kind: null, status: 'rescheduled' } as const;

it('a lesson somebody else held at its hour says so (docs/81 §5.7)', () => {
  const row = { ...CLOSED, given_to_stand_in: true };
  render(<AttendanceStatus row={row} />, { wrapper: configWrapper() });
  expect(screen.getByText(t.lessons.givenAway.full)).toBeTruthy();
});

it('a lesson that moved keeps its word', () => {
  render(<AttendanceStatus row={CLOSED} />, { wrapper: configWrapper() });
  expect(screen.getByText(t.enums.lessonStatus.rescheduled)).toBeTruthy();
});
