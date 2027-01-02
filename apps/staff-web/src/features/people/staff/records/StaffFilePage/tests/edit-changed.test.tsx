import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { ApiError, t } from '@ab/web-kit';
import { COORDINATION } from '@/features/people/staff/testing/people';
import {
  button,
  dialogOf,
  fileTitle,
  openFile,
  PERSON,
  sentOf,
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
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(new RegExp(`^${label}`)), { target: { value } });
const save = () => fireEvent.click(button(t.common.save));
const changed = () => Promise.reject(new ApiError(409, { code: 'changed' }));

/** The form is open on version 1 while the server already holds version 2. */
async function openStale(theirs: Partial<typeof PERSON>) {
  const store = openFile(mockApi);
  await fileTitle();
  fireEvent.click(button(t.common.edit));
  const dialog = dialogOf(F.edit.title.replace('{name}', PERSON.name));
  await dialog.findByRole('option', { name: COORDINATION.name });
  store.file = { ...PERSON, ...theirs, version: 2 };
  mockApi.onWrite(changed);
  return { store, dialog };
}

describe('two people edit one file', () => {
  it('names what the other one changed, shows it, and keeps what was typed', async () => {
    const { id, name } = COORDINATION;
    const { dialog } = await openStale({ department: { id, name } });
    type(N.jobTitle, 'مسؤولة مبيعات');
    save();
    const notice = F.changed.fields.replace('{fields}', N.department);
    expect(await dialog.findByText(notice)).toBeTruthy();
    expect(dialog.getByDisplayValue('مسؤولة مبيعات')).toBeTruthy();
    const select = dialog.getByRole<HTMLSelectElement>('combobox', { name: N.department });
    expect(select.value).toBe(id);
  });

  it('the next save goes on the new version and leaves the other one’s change alone', async () => {
    const { id, name } = COORDINATION;
    const phone_e164 = '+966500000177';
    const { dialog, store } = await openStale({ department: { id, name }, phone_e164 });
    type(N.jobTitle, 'مسؤولة مبيعات');
    save();
    await dialog.findByRole('alert');
    mockApi.onWrite(() => store.file);
    save();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(sentOf(mockApi).at(-1)?.body).toEqual({ job_title: 'مسؤولة مبيعات', version: 2 });
  });

  it('when both wrote the same field, mine stays and the notice names it', async () => {
    const { dialog } = await openStale({ job_title: 'محاسبة' });
    type(N.jobTitle, 'مسؤولة مبيعات');
    save();
    const notice = F.changed.fields.replace('{fields}', N.jobTitle);
    expect(await dialog.findByText(notice)).toBeTruthy();
    expect(dialog.getByDisplayValue('مسؤولة مبيعات')).toBeTruthy();
  });

  it('a change this form does not show is said without a list', async () => {
    const { dialog } = await openStale({ ended_on: '2027-01-31', end_kind: 'other' });
    type(N.jobTitle, 'مسؤولة مبيعات');
    save();
    expect(await dialog.findByText(F.changed.plain)).toBeTruthy();
  });
});
