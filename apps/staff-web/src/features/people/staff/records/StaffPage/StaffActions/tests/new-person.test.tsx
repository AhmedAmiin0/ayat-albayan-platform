import type { StaffCandidate } from '@ab/shared';
import { aStaffMember } from '@ab/shared/testing';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { ApiError, t } from '@ab/web-kit';
import { openList } from '@/features/people/staff/testing/list-host';
import { CANDIDATES, COORDINATION, HUDA } from '@/features/people/staff/testing/people';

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
const made = aStaffMember().file();
const sent = () => mockApi.writes().map(({ method, path, body }) => ({ method, path, body }));
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(new RegExp(`^${label}`)), { target: { value } });
const save = () => fireEvent.click(screen.getByRole('button', { name: N.submit }));

async function openForm(candidates: StaffCandidate[] = CANDIDATES) {
  const opened = openList(mockApi, { pages: [HUDA], candidates });
  await screen.findByRole('link', { name: HUDA.name });
  fireEvent.click(screen.getByRole('button', { name: t.hr.list.add }));
  const dialog = within(screen.getByRole('dialog', { name: N.title }));
  return { opened, dialog };
}

describe('a new person on the staff list', () => {
  it('somebody without an account is added by name, and the file opens', async () => {
    mockApi.onWrite(() => made);
    const { opened } = await openForm();
    type(N.name, 'هالة فؤاد');
    type(N.jobTitle, 'محاسبة');
    type(N.department, COORDINATION.id);
    type(N.workKind, 'freelancer');
    type(N.startedOn, '2027-01-10');
    save();
    await waitFor(() => expect(opened).toEqual([made.id]));
    expect(sent()).toEqual([
      {
        method: 'POST',
        path: '/hr/staff',
        body: {
          teacher_id: null,
          profile_id: null,
          own_name: 'هالة فؤاد',
          own_phone_e164: null,
          job_title: 'محاسبة',
          department_id: COORDINATION.id,
          work_kind: 'freelancer',
          started_on: '2027-01-10',
        },
      },
    ]);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('for somebody who has an account the name and number come from it', async () => {
    mockApi.onWrite(() => made);
    const { opened, dialog } = await openForm();
    type(N.name, 'اسم كُتب قبل الاختيار');
    const [, candidate] = CANDIDATES;
    type(N.who, dialog.getByRole<HTMLOptionElement>('option', { name: /محمود علي/ }).value);
    expect(screen.queryByLabelText(new RegExp(`^${N.name}`))).toBeNull();
    save();
    await waitFor(() => expect(opened).toHaveLength(1));
    expect(sent()[0]?.body).toMatchObject({
      teacher_id: candidate?.teacher_id,
      profile_id: candidate?.profile_id,
      own_name: null,
      own_phone_e164: null,
    });
  });

  it('without a name nothing is sent, and a number that is none is said', async () => {
    await openForm();
    save();
    expect(await screen.findByText(t.common.required)).toBeTruthy();
    type(N.name, 'هالة فؤاد');
    type(N.phone, '12');
    save();
    expect(await screen.findByText(t.common.phoneErrors.invalid_length)).toBeTruthy();
    const number = screen.getByLabelText(new RegExp(`^${N.phone}`));
    await waitFor(() => expect(document.activeElement).toBe(number));
    expect(number.getAttribute('aria-invalid')).toBe('true');
    expect(screen.queryByText(t.common.required)).toBeNull();
    expect(sent()).toEqual([]);
  });

  it('with nobody left to choose the form asks for the name alone', async () => {
    await openForm([]);
    expect(screen.queryByLabelText(new RegExp(`^${N.who}`))).toBeNull();
    expect(screen.getByLabelText(new RegExp(`^${N.name}`))).toBeTruthy();
  });

  it('departments that cannot be read are said, and asked for again', async () => {
    openList(mockApi, { departments: Promise.reject(new ApiError(500, {})) });
    fireEvent.click(await screen.findByRole('button', { name: t.hr.list.add }));
    const dialog = within(screen.getByRole('dialog', { name: N.title }));
    expect((await dialog.findByRole('alert')).textContent).toContain(t.hr.departments.loadError);
    mockApi.answer('GET', '/hr/departments', { items: [COORDINATION], without: 0 });
    fireEvent.click(dialog.getByRole('button', { name: t.common.retry }));
    expect(await dialog.findByRole('option', { name: COORDINATION.name })).toBeTruthy();
  });
});
