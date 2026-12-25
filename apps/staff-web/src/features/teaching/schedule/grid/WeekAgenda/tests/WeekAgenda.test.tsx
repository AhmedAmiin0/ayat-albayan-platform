import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { lesson } from '@/features/teaching/schedule/lesson/lesson-fixture';
import { T_ABRAR, T_FATMA } from '@/features/teaching/schedule/overview-fixture';
import { WeekAgenda } from '@/features/teaching/schedule/grid/WeekAgenda';
import { configWrapper } from '@ab/web-kit/testing';

const DAY = '2026-10-04';
const row = (teacher: typeof T_ABRAR) => ({
  id: teacher.id,
  teacher,
  name: teacher.display_name_ar,
  days: new Map([[DAY, [lesson()]]]),
});

describe('WeekAgenda (the week on a phone)', () => {
  it('names each teacher in their own text beside the initials circle, so the name reads alone', () => {
    render(
      <WeekAgenda
        days={[DAY]}
        today={DAY}
        rows={[row(T_ABRAR), row(T_FATMA)]}
        onOpen={() => undefined}
      />,
      { wrapper: configWrapper() },
    );
    expect(screen.getByText(T_ABRAR.display_name_ar, { exact: true }).tagName).toBe('SPAN');
    expect(screen.getByText(T_FATMA.display_name_ar, { exact: true })).toBeTruthy();
  });
});
