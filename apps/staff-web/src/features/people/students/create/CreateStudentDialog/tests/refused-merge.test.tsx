import { ApiError, t } from '@ab/web-kit';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { STUDENTS_KEY } from '@/features/people/students/api';
import { CreateStudentDialog } from '@/features/people/students/create/CreateStudentDialog';

const api = vi.hoisted(() => ({ createStudent: vi.fn(), mergeStudents: vi.fn() }));
vi.mock('@/features/people/students/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  ...api,
}));

const SUHAILA = { id: 's1', code: 'AB-0183', name: 'سهيلة', status: 'trial' };
const DUPLICATE = { message: 'duplicate_student', guardian_id: 'g1', candidates: [SUHAILA] };
const REFUSED = new ApiError(409, { code: 'gender_rule' });
const LIST = [...STUDENTS_KEY, 'list'];
const ADDED = t.genderRule.createdNotMerged.replace('{name}', 'سهيله');

/** Opens the form, types a student who is on file already and chooses to merge. */
async function toMerge() {
  const client = new QueryClient();
  client.setQueryData(LIST, []);
  const onDone = vi.fn();
  render(
    <QueryClientProvider client={client}>
      <CreateStudentDialog onClose={vi.fn()} onDone={onDone} />
    </QueryClientProvider>,
  );
  const type = (label: string, value: string) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  type(t.guardians.phone, '0501234567');
  type(t.guardians.name, 'ام جود');
  type(t.leads.studentName, 'سهيله');
  fireEvent.click(screen.getByRole('button', { name: t.common.save }));
  fireEvent.click(await screen.findByRole('button', { name: t.students.merge }));
  return { client, onDone };
}
const confirm = () => fireEvent.click(screen.getByRole('button', { name: t.common.confirm }));

describe('CreateStudentDialog: the merge into her file is refused (R-OPEN-01, R-STU-03)', () => {
  beforeEach(() => {
    api.createStudent.mockReset().mockRejectedValueOnce(new ApiError(409, DUPLICATE));
    api.mergeStudents.mockReset();
  });

  it('says that the new file was added, by its name, and reads the list again', async () => {
    api.createStudent.mockResolvedValueOnce({ id: 's2' });
    api.mergeStudents.mockRejectedValueOnce(REFUSED);
    const { client, onDone } = await toMerge();
    expect(client.getQueryState(LIST)?.isInvalidated).toBe(false);
    confirm();
    expect(await screen.findByText(ADDED)).toBeTruthy();
    expect(client.getQueryState(LIST)?.isInvalidated).toBe(true);
    expect(onDone).not.toHaveBeenCalled();
  });

  it('a second try merges the file that exists: no second student', async () => {
    api.createStudent.mockResolvedValueOnce({ id: 's2' });
    api.mergeStudents.mockRejectedValueOnce(REFUSED).mockResolvedValueOnce({ merge_id: 'm1' });
    const { onDone } = await toMerge();
    confirm();
    await screen.findByText(ADDED);
    confirm();
    await waitFor(() => expect(onDone).toHaveBeenCalledWith(t.students.mergeDone));
    // The save that found the double, then the one forced create.
    expect(api.createStudent).toHaveBeenCalledTimes(2);
    expect(api.mergeStudents).toHaveBeenLastCalledWith({ keptId: 's1', mergedId: 's2' });
  });

  it('when the new file itself is refused, nothing says it was added', async () => {
    api.createStudent.mockRejectedValueOnce(REFUSED);
    const { client } = await toMerge();
    confirm();
    expect(await screen.findByText(t.genderRule.refused)).toBeTruthy();
    expect(client.getQueryState(LIST)?.isInvalidated).toBe(false);
    expect(api.mergeStudents).not.toHaveBeenCalled();
  });
});
