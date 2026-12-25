import { aStaffMember } from '@ab/shared/testing';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { ApiError, t } from '@ab/web-kit';
import { COORDINATION, HUDA } from '@/features/people/staff/testing/people';
import {
  button,
  dialogOf,
  fileTitle,
  openFile,
  PERSON,
  sentOf,
  type FileScene,
} from '@/features/people/staff/testing/file-host';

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

const F = t.hr.file;
const N = t.hr.newPerson;
const PATH = `/hr/staff/${PERSON.id}`;
const titleFor = (name: string) => F.edit.title.replace('{name}', name);
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(new RegExp(`^${label}`)), { target: { value } });
const save = () => fireEvent.click(button(t.common.save));

async function openEdit(scene: FileScene = {}) {
  const store = openFile(mockApi, scene);
  await fileTitle(store.file.name);
  button(t.common.edit).focus();
  fireEvent.click(button(t.common.edit));
  const dialog = dialogOf(titleFor(store.file.name));
  await dialog.findByRole('option', { name: COORDINATION.name });
  return { store, dialog };
}

describe('editing one person', () => {
  it('sends what changed and nothing else, then shows it and gives the focus back', async () => {
    const { store } = await openEdit();
    mockApi.onWrite(() => {
      store.file = { ...store.file, job_title: 'مسؤولة مبيعات', version: 2 };
      return store.file;
    });
    type(N.jobTitle, ' مسؤولة مبيعات ');
    save();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(sentOf(mockApi)).toEqual([
      { method: 'PATCH', path: PATH, body: { job_title: 'مسؤولة مبيعات', version: 1 } },
    ]);
    expect(screen.getAllByText(/مسؤولة مبيعات/)).toHaveLength(2);
    expect(document.activeElement).toBe(button(t.common.edit));
  });

  it('with nothing changed it closes and sends nothing', async () => {
    await openEdit();
    save();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(sentOf(mockApi)).toEqual([]);
  });

  it('answers where the person lives, empties a day and lets a department go', async () => {
    const { dialog, store } = await openEdit({ file: { ...PERSON, lives_abroad: null } });
    mockApi.onWrite(() => store.file);
    fireEvent.click(dialog.getByRole('radio', { name: F.residences.abroad }));
    type(N.startedOn, '');
    type(N.department, '');
    save();
    await waitFor(() => expect(sentOf(mockApi)).toHaveLength(1));
    expect(sentOf(mockApi)[0]?.body).toEqual({
      department_id: null,
      lives_abroad: true,
      started_on: null,
      version: 1,
    });
  });

  it('nobody is offered as their own leader, and choosing nobody is a choice', async () => {
    const { dialog, store } = await openEdit();
    mockApi.onWrite(() => store.file);
    expect(await dialog.findByRole('radio', { name: new RegExp(HUDA.name) })).toBeTruthy();
    expect(dialog.queryByRole('radio', { name: new RegExp(PERSON.name) })).toBeNull();
    fireEvent.click(dialog.getByRole('radio', { name: t.hr.picker.none }));
    save();
    await waitFor(() => expect(sentOf(mockApi)).toHaveLength(1));
    expect(sentOf(mockApi)[0]?.body).toEqual({ manager_id: null, version: 1 });
  });

  it('a department that was switched off stays the person’s own', async () => {
    const off = { id: 'f6000000-0000-4000-8000-000000000009', name: 'قسم قديم' };
    const { dialog } = await openEdit({ file: { ...PERSON, department: off } });
    const select = dialog.getByRole<HTMLSelectElement>('combobox', { name: N.department });
    expect(select.selectedOptions[0]?.textContent).toBe(off.name);
  });

  it('for a person with an account the name and number are not asked here', async () => {
    const { dialog } = await openEdit({ file: aStaffMember().file() });
    expect(dialog.queryByLabelText(new RegExp(`^${N.name}`))).toBeNull();
    expect(dialog.queryByLabelText(new RegExp(`^${N.phone}`))).toBeNull();
    expect(dialog.getByText(F.edit.linked)).toBeTruthy();
  });

  it('their own name is needed and their number is checked before anything is sent', async () => {
    const { store } = await openEdit();
    mockApi.onWrite(() => store.file);
    type(N.phone, '12');
    save();
    expect(await screen.findByText(t.common.phoneErrors.invalid_length)).toBeTruthy();
    type(N.phone, '+966500000102');
    type(N.name, '');
    save();
    expect(await screen.findByText(t.common.required)).toBeTruthy();
    expect(sentOf(mockApi)).toEqual([]);
    type(N.name, 'نورة سالم أحمد');
    save();
    await waitFor(() => expect(sentOf(mockApi)).toHaveLength(1));
    expect(sentOf(mockApi)[0]?.body).toEqual({
      own_name: 'نورة سالم أحمد',
      own_phone_e164: '+966500000102',
      version: 1,
    });
  });

  it('a refusal is said in the form, which stays as it was typed', async () => {
    const { dialog } = await openEdit();
    mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'manager_circle' })));
    type(N.jobTitle, 'محاسبة');
    save();
    expect(await dialog.findByText(t.hr.staff.errors.manager_circle)).toBeTruthy();
    expect(dialog.getByDisplayValue('محاسبة')).toBeTruthy();
  });
});
