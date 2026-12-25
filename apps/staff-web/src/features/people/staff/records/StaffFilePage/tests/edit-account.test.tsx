import { aStaffMember } from '@ab/shared/testing';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { ApiError, t } from '@ab/web-kit';
import {
  button,
  dialogOf,
  fileTitle,
  openFile,
  PERSON,
  sentOf,
  type FileScene,
} from '@/features/people/staff/testing/file-host';
import { HR_KEYS } from '@/features/people/staff/testing/hr-harness';
import { CANDIDATES, COORDINATION } from '@/features/people/staff/testing/people';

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

const E = t.hr.file.edit;
const N = t.hr.newPerson;
const [, both, login] = CANDIDATES;
const ACCOUNTS = '/hr/staff/candidates';
const WITHOUT_PAPERS = HR_KEYS.filter((key) => key !== 'staff.papers');
const field = (label: string) =>
  screen.queryByLabelText<HTMLInputElement | HTMLSelectElement>(new RegExp(`^${label}`));
const type = (label: string, value = '') => {
  const input = field(label);
  if (!input) throw new Error(`no field ${label}`);
  fireEvent.change(input, { target: { value } });
};
const save = () => fireEvent.click(button(t.common.save));

async function openEdit(scene: FileScene = {}, onceThere = (): unknown => undefined) {
  const store = openFile(mockApi, { candidates: CANDIDATES, ...scene });
  await fileTitle(store.file.name);
  onceThere();
  fireEvent.click(button(t.common.edit));
  const dialog = dialogOf(E.title.replace('{name}', store.file.name));
  await dialog.findByRole('option', { name: COORDINATION.name });
  return { store, dialog };
}
/** The form with the account of the first candidate chosen. */
async function openChosen(scene: FileScene = {}) {
  const opened = await openEdit(scene);
  await opened.dialog.findByRole('option', { name: new RegExp(login?.name ?? '') });
  type(N.who, login?.profile_id ?? '');
  return opened;
}

describe('the file of somebody who got an account later', () => {
  it('is tied to that account, which then brings the name and the number', async () => {
    const { store, dialog } = await openChosen();
    mockApi.onWrite(() => store.file);
    expect([field(N.name), field(N.phone)]).toEqual([null, null]);
    expect(dialog.getByText(E.linked)).toBeTruthy();
    save();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(sentOf(mockApi)).toEqual([
      {
        method: 'PATCH',
        path: `/hr/staff/${PERSON.id}`,
        body: { teacher_id: null, profile_id: login?.profile_id, version: 1 },
      },
    ]);
  });

  it('a teacher with a login is tied to both, beside what else was changed', async () => {
    const { store } = await openChosen();
    mockApi.onWrite(() => store.file);
    type(N.who, both?.teacher_id ?? '');
    type(N.jobTitle, 'مشرفة');
    save();
    await waitFor(() => expect(sentOf(mockApi)).toHaveLength(1));
    const { teacher_id, profile_id } = both ?? {};
    expect(sentOf(mockApi)[0]?.body).toEqual({
      ...{ teacher_id, profile_id, job_title: 'مشرفة', version: 1 },
    });
  });

  it('starts with nobody chosen, and going back to that asks for the name again', async () => {
    const { dialog } = await openChosen();
    expect(dialog.getAllByRole('option')[0]?.textContent).toBe(E.noAccount);
    type(N.who, '');
    expect(field(N.name)?.value).toBe(PERSON.name);
    save();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(sentOf(mockApi)).toEqual([]);
  });

  it('a number left half typed does not stop it', async () => {
    const { store } = await openEdit();
    mockApi.onWrite(() => store.file);
    type(N.phone, '12');
    type(N.who, login?.profile_id ?? '');
    save();
    await waitFor(() => expect(sentOf(mockApi)).toHaveLength(1));
  });
});

describe('when there is nothing to tie', () => {
  it('a file that has an account already asks for none', async () => {
    const { dialog } = await openEdit({ file: aStaffMember().file() });
    expect(dialog.getByText(E.linked)).toBeTruthy();
    expect(field(N.who)).toBeNull();
    expect(mockApi.requests().some(({ path }) => path === ACCOUNTS)).toBe(false);
  });

  it('with nobody left to choose the one choice stays, so the form does not jump', async () => {
    const { dialog } = await openEdit({ candidates: [] });
    await waitFor(() => expect(dialog.queryByText(t.common.loading)).toBeNull());
    expect(field(N.who)?.textContent).toBe(E.noAccount);
    expect(field(N.name)).not.toBeNull();
  });

  it('whoever may not see staff papers is not asked: the server would refuse them', async () => {
    await openEdit({ keys: WITHOUT_PAPERS });
    expect(field(N.who)).toBeNull();
    expect(field(N.name)).not.toBeNull();
    expect(mockApi.requests().some(({ path }) => path === ACCOUNTS)).toBe(false);
  });

  it('accounts that did not load are said, and asked for again', async () => {
    const { dialog } = await openEdit({}, () =>
      mockApi.answer('GET', ACCOUNTS, Promise.reject(new ApiError(500, {}))),
    );
    const said = await dialog.findByText(new RegExp(t.hr.existing.loadError));
    expect(said.closest('[role="alert"]')).not.toBeNull();
    mockApi.answer('GET', ACCOUNTS, { items: CANDIDATES });
    fireEvent.click(dialog.getByRole('button', { name: t.common.retry }));
    expect(await dialog.findByRole('option', { name: /محمود علي/ })).toBeTruthy();
  });
});
