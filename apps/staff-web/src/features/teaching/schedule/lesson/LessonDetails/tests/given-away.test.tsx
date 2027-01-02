import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { configWrapper } from '@ab/web-kit/testing';
import { lesson } from '@/features/teaching/schedule/lesson/lesson-fixture';
import { LessonDetails } from '@/features/teaching/schedule/lesson/LessonDetails/LessonDetails';

it('the drawer of a lesson somebody else holds at its hour never says it moved', () => {
  const given = { ...lesson({ status: 'rescheduled' }), given_to_stand_in: true };
  render(<LessonDetails lesson={given} />, { wrapper: configWrapper() });
  expect(screen.getByText(t.lessons.givenAway.full)).toBeTruthy();
  expect(screen.queryByText(t.enums.lessonStatus.rescheduled)).toBeNull();
});
