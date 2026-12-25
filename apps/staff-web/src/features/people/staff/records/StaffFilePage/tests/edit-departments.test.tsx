import { fireEvent, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { COORDINATION, TEACHING } from '@/features/people/staff/testing/people';
import {
  button,
  dialogOf,
  fileTitle,
  openFile,
  PERSON,
} from '@/features/people/staff/testing/file-host';
import { refusal } from '@/test/leave-harness';

const mockApi = mockCall({ strict: true });
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  Link: (await import('@/features/people/staff/testing/fake-link')).FakeLink,
}));
afterEach(() => mockApi.reset());

const DEPARTMENTS = '/hr/departments';
const LIST = { items: [TEACHING, COORDINATION], without: 0 };

async function openEdit(departments: unknown) {
  openFile(mockApi);
  mockApi.answer('GET', DEPARTMENTS, departments);
  await fileTitle();
  fireEvent.click(button(t.common.edit));
  return dialogOf(t.hr.file.edit.title.replace('{name}', PERSON.name));
}
const names = (dialog: Awaited<ReturnType<typeof openEdit>>) =>
  dialog.getByRole<HTMLSelectElement>('combobox', { name: t.hr.newPerson.department }).textContent;

describe('the departments of the edit form', () => {
  it('while they load it says so, and the own one is there', async () => {
    let answer: (list: typeof LIST) => void = () => undefined;
    const dialog = await openEdit(new Promise((resolve) => (answer = resolve)));
    expect(dialog.getByText(t.common.loading)).toBeTruthy();
    expect(names(dialog)).toContain(TEACHING.name);
    answer(LIST);
    await waitFor(() => expect(names(dialog)).toContain(COORDINATION.name));
    expect(dialog.queryByText(t.common.loading)).toBeNull();
  });

  it('a list that cannot be read says so and is tried again', async () => {
    const dialog = await openEdit(refusal(500));
    const line = await dialog.findByRole('alert');
    expect(line.textContent).toContain(t.hr.departments.loadError);
    mockApi.answer('GET', DEPARTMENTS, LIST);
    fireEvent.click(dialog.getByRole('button', { name: t.common.retry }));
    await waitFor(() => expect(names(dialog)).toContain(COORDINATION.name));
    expect(dialog.queryByRole('alert')).toBeNull();
  });
});
