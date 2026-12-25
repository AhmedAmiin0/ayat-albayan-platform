import { STUDENT_STATUSES } from '@ab/catalog';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { StudentProfileForm } from '@/features/people/students/profile/StudentProfileForm/StudentProfileForm';
import type { StudentProfile } from '@ab/shared';
import { byPath, mockCall } from '@ab/testing/mock-call';

const TEACHER_ID = vi.hoisted(() => '11111111-1111-4111-8111-111111111111');
const ABRAR = vi.hoisted(() => ({ id: TEACHER_ID, display_name_ar: 'أبرار', meeting_link: null }));
const api = vi.hoisted(() => ({ updateStudent: vi.fn(), teachers: vi.fn() }));
vi.mock('@/features/people/students/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  updateStudent: api.updateStudent,
}));
const mockApi = mockCall();
mockApi.onRead(byPath(async (path) => api.teachers(path)));
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const STUDENT = {
  id: 's1',
  name: 'سهيلة',
  program: 'quran',
  status: 'trial',
  teacher_id: null,
  tz: 'Asia/Riyadh',
  level: null,
  memorized: null,
  goal: null,
  riwaya: null,
  meeting_link_override: null,
  notes: null,
} as StudentProfile;

function renderForm(over: Partial<StudentProfile> = {}) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <StudentProfileForm student={{ ...STUDENT, ...over }} />
    </QueryClientProvider>,
  );
}

describe('StudentProfileForm (R-STU-05)', () => {
  beforeEach(() => {
    api.updateStudent.mockReset();
    api.teachers.mockReset().mockResolvedValue([ABRAR]);
  });

  it('the admin status select offers all eight statuses in the display order (owner 2026-10-15)', async () => {
    renderForm();
    await screen.findByText('أبرار');
    const select = screen.getByLabelText<HTMLSelectElement>(t.students.status);
    expect(select.value).toBe('trial');
    expect([...select.options].map((o) => o.value)).toEqual([...STUDENT_STATUSES]);
    expect([...select.options].map((o) => o.textContent)).toEqual(
      STUDENT_STATUSES.map((st) => t.enums.studentStatus[st]),
    );
  });

  it('saves level, status and teacher as a PATCH', async () => {
    api.updateStudent.mockResolvedValue(STUDENT);
    renderForm();
    await screen.findByText('أبرار');
    expect(screen.getByLabelText(t.students.tz).tagName).toBe('SELECT'); // picked, never typed (rule 6)
    fireEvent.change(screen.getByLabelText(t.students.tz), { target: { value: 'Africa/Cairo' } });
    fireEvent.change(screen.getByLabelText(t.students.level), { target: { value: 'جزء عم' } });
    fireEvent.change(screen.getByLabelText(t.students.status), { target: { value: 'active' } });
    fireEvent.change(screen.getByLabelText(t.students.teacher), { target: { value: TEACHER_ID } });
    fireEvent.click(screen.getByRole('button', { name: t.common.save }));
    await screen.findByText(t.students.updated);
    expect(api.updateStudent).toHaveBeenCalledWith(
      's1',
      { level: 'جزء عم', status: 'active', expected_status: 'trial', teacher_id: TEACHER_ID, tz: 'Africa/Cairo' },
    );
  });

  it('a girl whose teacher is a man: he stays, tagged, and the note says for how long', async () => {
    const hers = { ...ABRAR, gender: 'male', girl_list: 'women_only', current_man: true };
    api.teachers.mockResolvedValue([hers]);
    renderForm({ gender: 'female', teacher_id: TEACHER_ID });
    expect(await screen.findByRole('option', { name: `أبرار · ${t.genderRule.hers}` })).toBeTruthy();
    expect(api.teachers).toHaveBeenCalledWith('/students/teacher-options?studentId=s1');
    expect(screen.getByLabelText<HTMLSelectElement>(t.students.teacher).value).toBe(TEACHER_ID);
    expect(screen.getByText(`${t.genderRule.listNote} ${t.genderRule.hersNote}`)).toBeTruthy();
  });

  it('a refused gender keeps what was typed and says to choose a woman teacher first', async () => {
    api.updateStudent.mockRejectedValue(new ApiError(409, { code: 'gender_rule' }));
    renderForm();
    const gender = screen.getByLabelText<HTMLSelectElement>(t.students.gender);
    fireEvent.change(gender, { target: { value: 'female' } });
    fireEvent.click(screen.getByRole('button', { name: t.common.save }));
    expect((await screen.findByRole('alert')).textContent).toBe(t.genderRule.genderRefused);
    expect(gender.value).toBe('female');
  });

  it('shows the meeting-link hint and blocks an invalid link', async () => {
    renderForm();
    expect(screen.getByText(t.students.meetingLinkHint)).toBeTruthy();
    fireEvent.change(screen.getByLabelText(t.students.meetingLink), { target: { value: 'zoom' } });
    fireEvent.click(screen.getByRole('button', { name: t.common.save }));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe(t.students.invalidField.replace('{field}', t.students.meetingLink));
    await waitFor(() => expect(api.updateStudent).not.toHaveBeenCalled());
  });
});
