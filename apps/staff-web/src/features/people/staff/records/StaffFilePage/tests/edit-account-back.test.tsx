import type { StaffCandidate } from '@ab/shared';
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
} from '@/features/people/staff/testing/file-host';
import { hangUp, tell } from '@/features/people/staff/testing/live';
import { CANDIDATES } from '@/features/people/staff/testing/people';

vi.mock('@ab/web-kit/lib/http/supabase', async () => ({
  supabase: (await import('@/features/people/staff/testing/live')).supabase,
}));
const mockApi = mockCall({ strict: true });
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  Link: (await import('@/features/people/staff/testing/fake-link')).FakeLink,
}));
afterEach(() => {
  mockApi.reset();
  hangUp();
});

const N = t.hr.newPerson;
const TAKEN = t.hr.staff.errors.person_taken;
const [, both, login] = CANDIDATES;
const KEY = login?.profile_id ?? '';
const field = (label: string) =>
  screen.queryByLabelText<HTMLInputElement | HTMLSelectElement>(new RegExp(`^${label}`));
const type = (label: string, value: string) => {
  const input = field(label);
  if (!input) throw new Error(`no field ${label}`);
  fireEvent.change(input, { target: { value } });
};
const save = () => fireEvent.click(button(t.common.save));
const listNow = (items: StaffCandidate[]) =>
  mockApi.answer('GET', '/hr/staff/candidates', { items });
const others = CANDIDATES.slice(0, 2);

async function openWith(key: string) {
  const store = openFile(mockApi, { candidates: CANDIDATES });
  await fileTitle();
  fireEvent.click(button(t.common.edit));
  const dialog = dialogOf(t.hr.file.edit.title.replace('{name}', PERSON.name));
  await dialog.findByRole('option', { name: new RegExp(login?.name ?? '') });
  type(N.who, key);
  return { store, dialog };
}

/** The server refuses: a colleague's file took the account a moment before. */
async function refusedAsTaken() {
  const opened = await openWith(KEY);
  mockApi.onWrite(() => {
    listNow(others);
    return Promise.reject(new ApiError(409, { code: 'person_taken' }));
  });
  save();
  await opened.dialog.findByText(TAKEN);
  await waitFor(() => expect(field(N.name)).not.toBeNull());
  return { ...opened, sent: 1 };
}
/** The form itself stops: the account left the list before the save. */
async function stoppedAsTaken() {
  const opened = await openWith(KEY);
  listNow(others);
  await tell();
  await opened.dialog.findByText(TAKEN);
  save();
  await waitFor(() => expect(document.activeElement).toBe(field(N.who)));
  return { ...opened, sent: 0 };
}

describe('the other file is deleted, so the chosen account is free again', () => {
  it.each([
    ['the server had refused', refusedAsTaken],
    ['the form had stopped', stoppedAsTaken],
  ])('after %s: nothing is said any more and the next save goes out', async (_which, taken) => {
    const { store, sent } = await taken();
    listNow(CANDIDATES);
    await tell();
    await waitFor(() => expect(field(N.name)).toBeNull());
    expect(field(N.who)?.value).toBe(KEY);
    expect(screen.queryByText(TAKEN)).toBeNull();
    mockApi.onWrite(() => store.file);
    save();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(sentOf(mockApi)).toHaveLength(sent + 1);
    expect(sentOf(mockApi).at(-1)?.body).toEqual({
      ...{ teacher_id: null, profile_id: KEY, version: 1 },
    });
  });

  it('taken once more by the time of that save: said again', async () => {
    const { dialog } = await refusedAsTaken();
    listNow(CANDIDATES);
    await tell();
    await waitFor(() => expect(field(N.name)).toBeNull());
    save();
    expect(await dialog.findByText(TAKEN)).toBeTruthy();
    expect(sentOf(mockApi)).toHaveLength(2);
  });
});

describe('the login of the chosen teacher is taken off them meanwhile', () => {
  it('the teacher stays chosen, not the login that now stands alone', async () => {
    if (!both) throw new Error('no teacher with a login');
    const { dialog } = await openWith(both.teacher_id ?? '');
    const loginAlone = { ...both, teacher_id: null, name: 'محمود' };
    listNow([loginAlone, { ...both, profile_id: null }]);
    await tell();
    await dialog.findByRole('option', { name: /^محمود \(/ });
    expect(field(N.who)?.value).toBe(both.teacher_id);
  });
});
