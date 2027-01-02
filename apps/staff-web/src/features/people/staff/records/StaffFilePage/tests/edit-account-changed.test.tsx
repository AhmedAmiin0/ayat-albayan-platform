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
const LOST = t.hr.file.edit.numberLost;
const login = CANDIDATES[2];
const NAME = 'نورة سالم العتيبي';
const PHONE = '+966500000105';
const field = (label: string) =>
  screen.queryByLabelText<HTMLInputElement | HTMLSelectElement>(new RegExp(`^${label}`));
const type = (label: string, value: string) => {
  const input = field(label);
  if (!input) throw new Error(`no field ${label}`);
  fireEvent.change(input, { target: { value } });
};
const save = () => fireEvent.click(button(t.common.save));

/** A name and a number typed, then an account chosen that has none, and the file changed first. */
async function changedMeanwhile(typed = PHONE) {
  if (!login) throw new Error('no login');
  const file = { ...PERSON, phone_e164: null };
  const store = openFile(mockApi, { file, candidates: [{ ...login, phone_tail: null }] });
  await fileTitle();
  fireEvent.click(button(t.common.edit));
  const dialog = dialogOf(t.hr.file.edit.title.replace('{name}', PERSON.name));
  await dialog.findByRole('option', { name: new RegExp(login.name) });
  type(N.name, NAME);
  type(N.phone, typed);
  type(N.who, login.profile_id ?? '');
  mockApi.onWrite(() => {
    store.file = { ...file, job_title: 'محاسبة', version: 2 };
    return Promise.reject(new ApiError(409, { code: 'changed' }));
  });
  save();
  await waitFor(() => expect(field(N.jobTitle)?.value).toBe('محاسبة'));
  mockApi.onWrite(() => store.file);
  return dialog;
}

describe('somebody else saved the file first while an account was chosen', () => {
  it('the warning that the number will be lost stays with the choice', async () => {
    const dialog = await changedMeanwhile();
    expect(dialog.getByText(LOST)).toBeTruthy();
  });

  it('without the account the typed name and number are there again, and are saved', async () => {
    await changedMeanwhile();
    type(N.who, '');
    expect(field(N.name)?.value).toBe(NAME);
    save();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(sentOf(mockApi).at(-1)?.body).toEqual({
      ...{ own_name: NAME, own_phone_e164: PHONE, version: 2 },
    });
  });

  it('a number typed by half is there again too', async () => {
    await changedMeanwhile('+96650');
    const typed = () => field(N.phone)?.value.replace(/\D/g, '');
    type(N.who, '');
    expect(typed()).toMatch(/50$/);
  });
});
