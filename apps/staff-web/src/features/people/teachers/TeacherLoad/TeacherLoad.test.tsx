import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { teacherRowFixture } from '@ab/shared/testing';
import { TeacherLoad } from '@/features/people/teachers/TeacherLoad';

vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));

const row = (max: number | null, active: number, trial: number) =>
  teacherRowFixture({ id: 't-1', max_students: max, active_count: active, trial_count: trial });

const share = (container: HTMLElement) =>
  container.querySelector('[data-share]')?.getAttribute('data-share');

describe('TeacherLoad (UX-R2-24)', () => {
  it('draws subscribed plus trial over the maximum and prints both counts', () => {
    const { container } = render(<TeacherLoad teacher={row(12, 7, 2)} />);
    expect(share(container)).toBe('0.750');
    expect(container.textContent).toContain(t.teachers.loadOf.replace('{max}', '12'));
    expect(screen.getByText('7')).toBeTruthy();
    expect(screen.getByText('2')).toBeTruthy();
  });

  it('says there is no limit and draws no bar when the teacher has no maximum', () => {
    const { container } = render(<TeacherLoad teacher={row(null, 3, 1)} />);
    expect(share(container)).toBeUndefined();
    expect(screen.getByText(t.teachers.noMax)).toBeTruthy();
  });

  it('fills the bar, never past it, when the teacher is over the maximum', () => {
    const { container } = render(<TeacherLoad teacher={row(4, 4, 3)} />);
    expect(share(container)).toBe('1.000');
  });

  it('draws an empty track for a teacher with no students', () => {
    const { container } = render(<TeacherLoad teacher={row(10, 0, 0)} />);
    expect(share(container)).toBe('0.000');
  });
});
