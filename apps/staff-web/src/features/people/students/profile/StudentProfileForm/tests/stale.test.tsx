import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { StudentProfileForm } from '@/features/people/students/profile/StudentProfileForm/StudentProfileForm';
import type { StudentProfile } from '@ab/shared';

const api = vi.hoisted(() => ({ updateStudent: vi.fn() }));
vi.mock('@/features/people/students/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  ...api,
}));

const STUDENT = {
  id: 's1', name: 'طالب تجريبي', program: 'quran', status: 'active', teacher_id: null,
  tz: 'Asia/Riyadh', level: null, memorized: null, goal: null, riwaya: null,
  meeting_link_override: null, notes: null,
} as StudentProfile;

// The save's refetch has no API here: cancel it so the save ends (its message shows) inside the
// test, not after the DOM is torn down.
async function settled(client: QueryClient): Promise<void> {
  await client.cancelQueries();
  expect(await screen.findByText(t.students.updated)).toBeTruthy();
}

describe('StudentProfileForm: one source of truth with the edit dialog (UX-R2-3)', () => {
  beforeEach(() => api.updateStudent.mockReset());

  it('a touched form saved after the dialog renamed the student sends only its own change', async () => {
    api.updateStudent.mockResolvedValue({ ...STUDENT, name: 'اسم من الحوار', notes: 'ملاحظة' });
    const client = new QueryClient();
    const view = (s: StudentProfile) => (
      <QueryClientProvider client={client}><StudentProfileForm student={s} /></QueryClientProvider>
    );
    const { rerender } = render(view(STUDENT));
    fireEvent.change(screen.getByLabelText(t.students.notes), { target: { value: 'ملاحظة' } });
    rerender(view({ ...STUDENT, name: 'اسم من الحوار' }));
    fireEvent.click(screen.getByRole('button', { name: t.common.save }));
    await waitFor(() => expect(api.updateStudent).toHaveBeenCalledTimes(1));
    expect(api.updateStudent).toHaveBeenCalledWith('s1', { notes: 'ملاحظة' });
    await settled(client);
  });

  it('a save with nothing changed sends an empty patch, never the loaded values', async () => {
    api.updateStudent.mockResolvedValue(STUDENT);
    const client = new QueryClient();
    render(
      <QueryClientProvider client={client}>
        <StudentProfileForm student={STUDENT} />
      </QueryClientProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: t.common.save }));
    await waitFor(() => expect(api.updateStudent).toHaveBeenCalledWith('s1', {}));
    await settled(client);
  });
});
