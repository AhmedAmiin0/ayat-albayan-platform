import type { StudentProfile } from '@ab/shared';
import { t } from '@ab/web-kit';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { StudentProfileForm } from '@/features/people/students/profile/StudentProfileForm';

export const showForm = (student: StudentProfile) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <StudentProfileForm student={student} />
    </QueryClientProvider>,
  );

export const field = (label: string) => screen.getByLabelText<HTMLSelectElement>(label);
export const teacher = () => field(t.students.teacher);
export const choose = (select: HTMLSelectElement, value: string) =>
  fireEvent.change(select, { target: { value } });
export const offered = () => [...teacher().options].map((o) => o.value);
export const save = () => fireEvent.click(screen.getByRole('button', { name: t.common.save }));
