import type { StaffCandidate } from '@ab/shared';
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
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
const ACCOUNTS = '/hr/staff/candidates';
const [first, both, login] = CANDIDATES;
const KEY = login?.profile_id ?? '';
const field = (label: string) =>
  screen.queryByLabelText<HTMLInputElement | HTMLSelectElement>(new RegExp(`^${label}`));
const type = (label: string, value: string) => {
  const input = field(label);
  if (!input) throw new Error(`no field ${label}`);
  fireEvent.change(input, { target: { value } });
};
const save = () => fireEvent.click(button(t.common.save));
const others = CANDIDATES.slice(0, 2);
const listNow = (items: StaffCandidate[]) => mockApi.answer('GET', ACCOUNTS, { items });

async function openChosen() {
  const store = openFile(mockApi, { candidates: CANDIDATES });
  await fileTitle();
  fireEvent.click(button(t.common.edit));
  const dialog = dialogOf(t.hr.file.edit.title.replace('{name}', PERSON.name));
  await dialog.findByRole('option', { name: new RegExp(login?.name ?? '') });
  type(N.who, KEY);
  mockApi.onWrite(() => store.file);
  return dialog;
}
/** The form with an account chosen that a colleague ties to another file. */
async function openLeft() {
  const dialog = await openChosen();
  listNow(others);
  await tell();
  await dialog.findByText(TAKEN);
  return dialog;
}

describe('the chosen account leaves the list before the save', () => {
  it('is said at the field, which still shows whom it was', async () => {
    await openLeft();
    const who = field(N.who);
    expect(who?.getAttribute('aria-invalid')).toBe('true');
    expect(who?.value).toBe(KEY);
    expect(field(N.name)?.value).toBe(PERSON.name);
  });

  it('stops the save, which goes to the field and sends nothing', async () => {
    const dialog = await openLeft();
    type(N.jobTitle, 'مشرفة');
    save();
    await waitFor(() => expect(document.activeElement).toBe(field(N.who)));
    expect(dialog.getAllByText(TAKEN)).toHaveLength(1);
    expect(sentOf(mockApi)).toEqual([]);
  });

  it.each([
    ['«no account» lets them go', '', { job_title: 'مشرفة' }],
    [
      'somebody else takes their place',
      both?.teacher_id ?? '',
      { teacher_id: both?.teacher_id, profile_id: both?.profile_id, job_title: 'مشرفة' },
    ],
  ])('%s, and the rest is saved', async (_how, key, changes) => {
    const dialog = await openLeft();
    type(N.jobTitle, 'مشرفة');
    save();
    await waitFor(() => expect(document.activeElement).toBe(field(N.who)));
    await dialog.findByRole('button', { name: t.common.save });
    type(N.who, key);
    expect(screen.queryByText(TAKEN)).toBeNull();
    save();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(sentOf(mockApi).map(({ body }) => body)).toEqual([{ ...changes, version: 1 }]);
  });
});

describe('the list is read again and the chosen person is still free', () => {
  it('an account that became a teacher meanwhile is tied as both', async () => {
    const dialog = await openChosen();
    if (!login || !first) throw new Error('no candidates');
    const teacher_id = 'f5000000-0000-4000-8000-000000000031';
    listNow([first, { ...login, teacher_id, name: 'سارة حسن علي' }]);
    await tell();
    await dialog.findByRole('option', { name: /سارة حسن علي/ });
    expect(screen.queryByText(TAKEN)).toBeNull();
    save();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(sentOf(mockApi)[0]?.body).toEqual({ teacher_id, profile_id: KEY, version: 1 });
  });

  it('its own save takes them off the list, which is not called taken while it waits', async () => {
    const dialog = await openChosen();
    let answer: (departments: object) => void = () => undefined;
    mockApi.answer('GET', '/hr/departments', new Promise((resolve) => (answer = resolve)));
    const asked = () => mockApi.requests().filter(({ path }) => path === ACCOUNTS).length;
    const before = asked();
    listNow(others);
    save();
    await waitFor(() => expect(asked()).toBe(before + 1));
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(sentOf(mockApi)).toHaveLength(1);
    expect(dialog.queryByText(TAKEN)).toBeNull();
    expect([field(N.who)?.value, field(N.name)]).toEqual([KEY, null]);
    answer({ items: [], without: 0 });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});
