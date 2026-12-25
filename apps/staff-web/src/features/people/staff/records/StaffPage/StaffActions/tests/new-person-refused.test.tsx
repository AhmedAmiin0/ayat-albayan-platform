import { aStaffMember } from '@ab/shared/testing';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { ApiError, t } from '@ab/web-kit';
import { openList } from '@/features/people/staff/testing/list-host';
import { hangUp, tell } from '@/features/people/staff/testing/live';
import { CANDIDATES, HUDA } from '@/features/people/staff/testing/people';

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
const [first, taken, last] = CANDIDATES;
const OTHERS = [first, last].filter((one) => one !== undefined);
const field = (label: string) =>
  screen.queryByLabelText<HTMLInputElement | HTMLSelectElement>(new RegExp(`^${label}`));
const type = (label: string, value: string) => {
  const input = field(label);
  if (!input) throw new Error(`no field ${label}`);
  fireEvent.change(input, { target: { value } });
};
const save = () => fireEvent.click(screen.getByRole('button', { name: N.submit }));

/** The form with somebody chosen whom somebody else adds before it is saved. */
async function openTaken(others: typeof CANDIDATES) {
  const opened = openList(mockApi, { pages: [HUDA], candidates: CANDIDATES });
  mockApi.onWrite(() => {
    mockApi.answer('GET', '/hr/staff/candidates', { items: others });
    return Promise.reject(new ApiError(409, { code: 'person_taken' }));
  });
  await screen.findByRole('link', { name: HUDA.name });
  fireEvent.click(screen.getByRole('button', { name: t.hr.list.add }));
  const dialog = within(screen.getByRole('dialog', { name: N.title }));
  type(N.who, dialog.getByRole<HTMLOptionElement>('option', { name: /محمود علي/ }).value);
  type(N.jobTitle, 'مشرف');
  save();
  await dialog.findByText(TAKEN);
  return opened;
}

describe('two at once: somebody added the chosen person a moment ago', () => {
  it('it says so where they were chosen, once, with what was typed kept', async () => {
    const opened = await openTaken(OTHERS);
    await waitFor(() => expect(field(N.name)).not.toBeNull());
    expect(field(N.who)?.value).toBe(taken?.teacher_id);
    expect(field(N.who)?.getAttribute('aria-invalid')).toBe('true');
    expect(field(N.jobTitle)?.value).toBe('مشرف');
    expect(screen.getAllByText(TAKEN)).toHaveLength(1);
    expect(opened).toEqual([]);
  });

  it('nothing is sent until they are let go; a typed name can then be saved', async () => {
    const made = aStaffMember().file();
    const opened = await openTaken(OTHERS);
    await waitFor(() => expect(field(N.name)).not.toBeNull());
    mockApi.onWrite(() => made);
    type(N.name, 'هالة فؤاد');
    save();
    await waitFor(() => expect(document.activeElement).toBe(field(N.who)));
    await screen.findByRole('button', { name: N.submit });
    expect(mockApi.writes()).toHaveLength(1);
    type(N.who, '');
    expect(screen.queryByText(TAKEN)).toBeNull();
    save();
    await waitFor(() => expect(opened).toEqual([made.id]));
    expect(mockApi.writes()[1]?.body).toMatchObject({
      teacher_id: null,
      profile_id: null,
      own_name: 'هالة فؤاد',
      job_title: 'مشرف',
    });
  });

  it('once the other file is deleted they are free again, and the next save goes out', async () => {
    const made = aStaffMember().file();
    const opened = await openTaken(OTHERS);
    await waitFor(() => expect(field(N.name)).not.toBeNull());
    mockApi.answer('GET', '/hr/staff/candidates', { items: CANDIDATES });
    await tell();
    await waitFor(() => expect(field(N.name)).toBeNull());
    expect(screen.queryByText(TAKEN)).toBeNull();
    mockApi.onWrite(() => made);
    save();
    await waitFor(() => expect(opened).toEqual([made.id]));
  });

  it('with nobody else to choose they can still be let go, and the question stays', async () => {
    await openTaken([]);
    await waitFor(() => expect(field(N.name)).not.toBeNull());
    type(N.who, '');
    expect(screen.queryByText(TAKEN)).toBeNull();
    expect(field(N.who)?.textContent).toBe(N.whoOwn);
  });
});

describe('the staff file is switched off while the form is open', () => {
  it('says that, not «try again»', async () => {
    mockApi.onWrite(() => Promise.reject(new ApiError(404, { code: 'hr_part_off' })));
    openList(mockApi, { pages: [HUDA] });
    await screen.findByRole('link', { name: HUDA.name });
    fireEvent.click(screen.getByRole('button', { name: t.hr.list.add }));
    type(N.name, 'هالة فؤاد');
    save();
    expect(await screen.findByText(t.hr.settingsPage.partOff)).toBeTruthy();
  });
});
