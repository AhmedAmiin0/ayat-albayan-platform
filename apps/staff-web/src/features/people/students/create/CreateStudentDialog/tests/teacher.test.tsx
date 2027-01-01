import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { CreateStudentDialog } from '@/features/people/students/create/CreateStudentDialog/CreateStudentDialog';
import { EMPTY_STUDENT, toCreateBody } from '@/features/people/students/create/create-student';
import { byPath, mockCall } from '@ab/testing/mock-call';

const api = vi.hoisted(() => ({ createStudent: vi.fn(), mergeStudents: vi.fn() }));
vi.mock('@/features/people/students/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  ...api,
}));
const mockApi = mockCall();
const ABRAR = { id: 't-abrar', display_name_ar: 'أبرار', meeting_link: null };
const OMAR = { id: 't-omar', display_name_ar: 'عمر', meeting_link: null };
const FOR_GIRL = { ...ABRAR, gender: 'female', girl_list: 'women_only' };
mockApi.onRead(
  byPath(async (path) => (path.includes('studentGender=female') ? [FOR_GIRL] : [ABRAR, OMAR])),
);
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

function renderDialog() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <CreateStudentDialog onClose={vi.fn()} onDone={vi.fn()} />
    </QueryClientProvider>,
  );
}

describe('«إضافة طالب»: «المعلم/المعلمة» (registration form)', () => {
  beforeEach(() => {
    api.createStudent.mockReset();
  });

  it('asks name and WhatsApp first, then age and gender (the form’s order)', () => {
    renderDialog();
    const labels = [
      t.leads.studentName,
      t.guardians.phone,
      t.students.age,
      t.students.gender,
      t.students.teacher,
      t.guardians.source,
    ];
    const html = document.body.textContent ?? '';
    const at = labels.map((x) => html.indexOf(x));
    expect(at.every((i) => i >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });

  it('the teacher list starts with the empty option and sends the pick', async () => {
    api.createStudent.mockResolvedValue({ id: 's2' });
    renderDialog();
    const select = screen.getByLabelText(t.students.teacher);
    await waitFor(() => expect(within(select).getAllByRole('option')).toHaveLength(3));
    expect(within(select).getAllByRole('option')[0]?.textContent).toBe(t.students.noTeacher);
    fireEvent.change(screen.getByLabelText(t.guardians.phone), { target: { value: '0501234567' } });
    fireEvent.change(screen.getByLabelText(t.guardians.name), { target: { value: 'ام جود' } });
    fireEvent.change(screen.getByLabelText(t.leads.studentName), { target: { value: 'سهيله' } });
    fireEvent.change(select, { target: { value: 't-abrar' } });
    fireEvent.click(screen.getByRole('button', { name: t.common.save }));
    await waitFor(() =>
      expect(api.createStudent).toHaveBeenCalledWith(
        expect.objectContaining({ teacher_id: 't-abrar' }),
      ),
    );
  });

  it('a girl: a woman picked before stays', async () => {
    renderDialog();
    const select = screen.getByLabelText<HTMLSelectElement>(t.students.teacher);
    await waitFor(() => expect(within(select).getAllByRole('option')).toHaveLength(3));
    fireEvent.change(select, { target: { value: 't-abrar' } });
    fireEvent.change(screen.getByLabelText(t.students.gender), { target: { value: 'female' } });
    expect(await screen.findByText(t.genderRule.listNote)).toBeTruthy();
    expect(select.value).toBe('t-abrar');
  });

  it('a girl: asks for women, forgets the man picked before, and says why a save failed', async () => {
    api.createStudent.mockRejectedValue(new ApiError(409, { code: 'gender_rule' }));
    renderDialog();
    const select = screen.getByLabelText<HTMLSelectElement>(t.students.teacher);
    await waitFor(() => expect(within(select).getAllByRole('option')).toHaveLength(3));
    fireEvent.change(select, { target: { value: 't-omar' } });
    fireEvent.change(screen.getByLabelText(t.students.gender), { target: { value: 'female' } });
    expect(await screen.findByText(t.genderRule.listNote)).toBeTruthy();
    await waitFor(() => expect(select.value).toBe(''));
    fireEvent.change(screen.getByLabelText(t.guardians.phone), { target: { value: '0501234567' } });
    fireEvent.change(screen.getByLabelText(t.guardians.name), { target: { value: 'ام جود' } });
    const name = screen.getByLabelText<HTMLInputElement>(t.leads.studentName);
    fireEvent.change(name, { target: { value: 'سهيله' } });
    fireEvent.click(screen.getByRole('button', { name: t.common.save }));
    expect(await screen.findByText(t.genderRule.refused)).toBeTruthy();
    expect(name.value).toBe('سهيله');
  });

  it('toCreateBody: no teacher picked sends no teacher_id', () => {
    expect(toCreateBody({ ...EMPTY_STUDENT, name: 'x' }, false)).not.toHaveProperty('teacher_id');
    expect(toCreateBody({ ...EMPTY_STUDENT, name: 'x', teacher_id: 't1' }, false)).toMatchObject({
      teacher_id: 't1',
    });
  });
});
