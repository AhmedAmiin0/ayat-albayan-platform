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
import { CANDIDATES } from '@/features/people/staff/testing/people';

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

const N = t.hr.newPerson;
const ERRORS = t.hr.staff.errors;
const login = CANDIDATES[2];
const field = (label: string) =>
  screen.queryByLabelText<HTMLInputElement | HTMLSelectElement>(new RegExp(`^${label}`));
const save = () => fireEvent.click(button(t.common.save));

/** The form with an account chosen, which the server then refuses with this answer. */
async function refused(status: number, body: object, meanwhile: () => void = () => undefined) {
  const store = openFile(mockApi, { candidates: CANDIDATES });
  await fileTitle();
  fireEvent.click(button(t.common.edit));
  const dialog = dialogOf(t.hr.file.edit.title.replace('{name}', PERSON.name));
  await dialog.findByRole('option', { name: new RegExp(login?.name ?? '') });
  const who = field(N.who);
  if (who) fireEvent.change(who, { target: { value: login?.profile_id } });
  mockApi.onWrite(() => {
    meanwhile();
    return Promise.reject(new ApiError(status, body));
  });
  save();
  return { dialog, store };
}

describe('an account that cannot be tied to the file', () => {
  it.each([
    [409, { code: 'login_mismatch' }, ERRORS.login_mismatch],
    [
      403,
      { code: 'permission_not_held', permission: 'staff.papers' },
      t.users.needsRight['staff.papers'],
    ],
  ])('%i: says why and keeps the choice (%o)', async (status, body, text) => {
    const { dialog } = await refused(status, body);
    expect(await dialog.findByText(text)).toBeTruthy();
    expect(field(N.who)?.value).toBe(login?.profile_id);
  });

  it('somebody else made a file for it a moment ago: said once, where it was chosen', async () => {
    const others = { items: CANDIDATES.slice(0, 2) };
    const { dialog } = await refused(409, { code: 'person_taken' }, () =>
      mockApi.answer('GET', '/hr/staff/candidates', others),
    );
    expect(await dialog.findByText(ERRORS.person_taken)).toBeTruthy();
    await waitFor(() => expect(field(N.name)?.value).toBe(PERSON.name));
    expect(dialog.getAllByText(ERRORS.person_taken)).toHaveLength(1);
    expect(field(N.who)?.value).toBe(login?.profile_id);
    save();
    await waitFor(() => expect(document.activeElement).toBe(field(N.who)));
    expect(sentOf(mockApi)).toHaveLength(1);
  });

  it('somebody else changed the file first: the choice stays for the next save', async () => {
    const { dialog, store } = await refused(409, { code: 'changed' }, () => {
      store.file = { ...PERSON, job_title: 'محاسبة', version: 2 };
    });
    await dialog.findByRole('alert');
    mockApi.onWrite(() => store.file);
    await waitFor(() => expect(field(N.jobTitle)?.value).toBe('محاسبة'));
    save();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(sentOf(mockApi).at(-1)?.body).toEqual({
      ...{ teacher_id: null, profile_id: login?.profile_id, version: 2 },
    });
  });

  it.each([
    ['another account', CANDIDATES[1]],
    ['the same account', login],
  ])('somebody else tied the file to %s first: theirs stays', async (_which, theirs) => {
    const { dialog, store } = await refused(409, { code: 'changed' }, () => {
      store.file = { ...PERSON, profile_id: theirs?.profile_id ?? null, version: 2 };
      const items = CANDIDATES.filter((one) => one !== theirs);
      mockApi.answer('GET', '/hr/staff/candidates', { items });
    });
    await waitFor(() => expect(field(N.who)).toBeNull());
    expect(dialog.getByText(t.hr.file.edit.linked)).toBeTruthy();
    save();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(sentOf(mockApi)).toHaveLength(1);
  });
});
