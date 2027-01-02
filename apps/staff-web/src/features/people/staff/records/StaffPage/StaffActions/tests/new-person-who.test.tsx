import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { ApiError, t } from '@ab/web-kit';
import { openList, type ListScene } from '@/features/people/staff/testing/list-host';
import { hangUp, tell } from '@/features/people/staff/testing/live';
import { CANDIDATES, HUDA, NOURA, TWINS } from '@/features/people/staff/testing/people';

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
const E = t.hr.existing;
const field = (label: string) =>
  screen.queryByLabelText<HTMLSelectElement>(new RegExp(`^${label}`));
const FILE = { id: NOURA.id, name: NOURA.name };
const MAY_HAVE_FILE = E.mayHaveFile.replace('{name}', FILE.name);

async function openForm(candidates: ListScene['candidates']) {
  openList(mockApi, { pages: [HUDA], candidates });
  await screen.findByRole('link', { name: HUDA.name });
  fireEvent.click(screen.getByRole('button', { name: t.hr.list.add }));
  return within(screen.getByRole('dialog', { name: N.title }));
}

describe('who a new person is, when the accounts did not load', () => {
  it('says so where the question stands, and asks for them again', async () => {
    const dialog = await openForm(Promise.reject(new ApiError(500, {})));
    expect((await dialog.findByRole('alert')).textContent).toContain(E.loadError);
    mockApi.answer('GET', '/hr/staff/candidates', { items: CANDIDATES });
    fireEvent.click(dialog.getByRole('button', { name: t.common.retry }));
    expect(await dialog.findByRole('option', { name: /محمود علي/ })).toBeTruthy();
    expect(dialog.queryByRole('alert')).toBeNull();
  });

  it('says that they are on their way', async () => {
    const dialog = await openForm(new Promise<never>(() => undefined));
    expect(field(N.who)).not.toBeNull();
    expect(dialog.getByText(t.common.loading).getAttribute('role')).toBe('status');
  });
});

describe('an account whose person may have a file already', () => {
  const [first, ...others] = CANDIDATES.map((one) => ({ ...one, same_name_file: null }));
  const choose = (value = '') => {
    const who = field(N.who);
    if (who) fireEvent.change(who, { target: { value } });
  };

  it('once chosen, names that file and leads to it', async () => {
    if (!first) throw new Error('no candidate');
    const dialog = await openForm([{ ...first, same_name_file: FILE }, ...others]);
    expect(dialog.queryByRole('link')).toBeNull();
    choose(first.teacher_id ?? '');
    const link = dialog.getByRole('link', { name: MAY_HAVE_FILE });
    expect(link.getAttribute('href')).toBe(`/admin/staff/${FILE.id}`);
    choose(others[1]?.profile_id ?? '');
    expect(dialog.queryByRole('link')).toBeNull();
  });
});

describe('the accounts of a new person', () => {
  it('two of one name show the end of their numbers', async () => {
    const dialog = await openForm(TWINS);
    const [, one, two] = await dialog.findAllByRole('option', { name: /^(?!$)/ });
    expect(one?.textContent).toMatch(/ 1234$/);
    expect(two?.textContent).toMatch(/ 5678$/);
  });

  it('once chosen says what it brings, who will see the file and that it is final', async () => {
    const dialog = await openForm(CANDIDATES);
    await dialog.findByRole('option', { name: /محمود علي/ });
    const { linked, tie } = t.hr.file.edit;
    const said = () => [linked, tie].map((line) => dialog.queryByText(line) !== null);
    expect(said()).toEqual([false, false]);
    const who = field(N.who);
    if (who) fireEvent.change(who, { target: { value: CANDIDATES[1]?.teacher_id } });
    expect(said()).toEqual([true, true]);
  });

  it('a number typed before an account without one is chosen is said to be lost', async () => {
    const [first] = CANDIDATES;
    const dialog = await openForm(first ? [{ ...first, phone_tail: null }] : []);
    await dialog.findByRole('option', { name: new RegExp(first?.name ?? '') });
    const change = (label: string, value: string) =>
      fireEvent.change(dialog.getByLabelText(new RegExp(`^${label}`)), { target: { value } });
    change(N.who, first?.teacher_id ?? '');
    expect(dialog.queryByText(N.numberLost)).toBeNull();
    change(N.who, '');
    change(N.phone, '+966500000105');
    change(N.who, first?.teacher_id ?? '');
    expect(dialog.getByText(N.numberLost)).toBeTruthy();
  });

  it('one that a colleague adds while it is chosen is said at once, at the field', async () => {
    const [first, ...others] = CANDIDATES;
    const dialog = await openForm(CANDIDATES);
    await dialog.findByRole('option', { name: new RegExp(first?.name ?? '') });
    const who = field(N.who);
    if (who) fireEvent.change(who, { target: { value: first?.teacher_id } });
    mockApi.answer('GET', '/hr/staff/candidates', { items: others });
    await tell();
    expect(await dialog.findByText(t.hr.staff.errors.person_taken)).toBeTruthy();
    expect(field(N.who)?.selectedOptions[0]?.textContent).toContain(first?.name);
  });
});
