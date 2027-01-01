import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { CreateStudentDialog } from '@/features/people/students/create/CreateStudentDialog';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const PATH = '/students/teacher-options';
const ABRAR = { id: 't-abrar', display_name_ar: 'أبرار', meeting_link: null };
const OMAR = { id: 't-omar', display_name_ar: 'عمر', meeting_link: null };
const FOR_GIRL = { ...ABRAR, gender: 'female', girl_list: 'women_only' };

const teacher = () => screen.getByLabelText<HTMLSelectElement>(t.students.teacher);
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const pickGender = (gender: 'female' | 'male') => type(t.students.gender, gender);

/** The dialog with everything but the gender filled in, and this teacher picked. */
async function openWith(teacherId: string) {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <CreateStudentDialog onClose={vi.fn()} onDone={vi.fn()} />
    </QueryClientProvider>,
  );
  await waitFor(() => expect(within(teacher()).getAllByRole('option')).toHaveLength(3));
  type(t.guardians.phone, '0501234567');
  type(t.guardians.name, 'ام جود');
  type(t.leads.studentName, 'سهيله');
  fireEvent.change(teacher(), { target: { value: teacherId } });
}

/** The body of POST /students after the save button. */
async function saved(): Promise<unknown> {
  fireEvent.click(screen.getByRole('button', { name: t.common.save }));
  await waitFor(() => expect(mockApi.writes()).toHaveLength(1));
  return mockApi.writes()[0]?.body;
}

describe('«إضافة طالب»: the teacher that is sent (R-OPEN-01)', () => {
  beforeEach(() => {
    mockApi.reset();
    mockApi.answer('GET', PATH, [ABRAR, OMAR]);
    mockApi.answer('GET', `${PATH}?studentGender=female`, [FOR_GIRL]);
    mockApi.answer('POST', '/students', { id: 's2' });
  });

  it('a man picked before the switch to a girl is not in the body', async () => {
    await openWith(OMAR.id);
    pickGender('female');
    await screen.findByText(t.genderRule.listNote);
    expect(teacher().value).toBe('');
    const body = await saved();
    expect(body).toMatchObject({ gender: 'female', name: 'سهيله' });
    expect(body).not.toHaveProperty('teacher_id');
  });

  it('a woman picked before the switch to a girl is sent', async () => {
    await openWith(ABRAR.id);
    pickGender('female');
    await screen.findByText(t.genderRule.listNote);
    expect(await saved()).toMatchObject({ gender: 'female', teacher_id: ABRAR.id });
  });

  it('a gender chosen by mistake and put right brings the picked teacher back', async () => {
    await openWith(OMAR.id);
    pickGender('female');
    await waitFor(() => expect(teacher().value).toBe(''));
    pickGender('male');
    await waitFor(() => expect(teacher().value).toBe(OMAR.id));
    expect(await saved()).toMatchObject({ gender: 'male', teacher_id: OMAR.id });
  });

  it('a list that could not be read takes no pick away: the server decides', async () => {
    mockApi.reset('read');
    mockApi.onRead(({ path }) => {
      if (path === PATH) return [ABRAR, OMAR];
      throw new ApiError(500);
    });
    await openWith(OMAR.id);
    pickGender('male');
    expect(await saved()).toMatchObject({ gender: 'male', teacher_id: OMAR.id });
  });
});
