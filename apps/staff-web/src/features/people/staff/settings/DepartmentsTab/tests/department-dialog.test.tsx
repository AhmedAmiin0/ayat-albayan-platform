import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { ApiError, t } from '@ab/web-kit';
import {
  COORDINATION,
  HUDA,
  NOURA,
  pageOf,
  TEACHING,
} from '@/features/people/staff/testing/people';
import { FILE_ON, openSettings } from '@/features/people/staff/testing/settings-host';

const mockApi = mockCall({ strict: true });
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  Link: (await import('@/features/people/staff/testing/fake-link')).FakeLink,
}));

const G = t.hr.departments;
const editName = G.edit.replace('{name}', TEACHING.name);
const pickName = G.pickLeaderOf.replace('{name}', COORDINATION.name);
const openDialog = async (button: string, title: string) => {
  fireEvent.click(await screen.findByRole('button', { name: button }));
  return within(screen.getByRole('dialog', { name: title }));
};
const typeName = (value: string) =>
  fireEvent.change(screen.getByRole('textbox', { name: G.dialog.name }), { target: { value } });
const save = () => fireEvent.click(screen.getByRole('button', { name: t.common.save }));
const sent = () => mockApi.writes().map(({ method, path, body }) => ({ method, path, body }));

beforeEach(async () => {
  mockApi.answer('GET', '/hr/paper-kinds', { items: [] });
  mockApi.answer('GET', '/hr/departments', { items: [TEACHING, COORDINATION], without: 0 });
  mockApi.answer('GET', '/hr/staff', pageOf([HUDA, NOURA]));
  await openSettings(mockApi, { stored: FILE_ON, tab: 'departments' });
});
afterEach(() => mockApi.reset());

describe('a department', () => {
  it('a new one needs only a name; its leader is chosen from the staff', async () => {
    mockApi.onWrite(() => ({ ...COORDINATION, name: 'الدعم' }));
    const dialog = await openDialog(G.add, G.add);
    expect(dialog.queryByRole('checkbox')).toBeNull();
    typeName('الدعم');
    fireEvent.click(await dialog.findByRole('radio', { name: /نورة سالم/ }));
    save();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(sent()).toEqual([
      { method: 'POST', path: '/hr/departments', body: { name: 'الدعم', leader_id: NOURA.id } },
    ]);
  });

  it('«choose a leader» opens its form, and only the leader is sent', async () => {
    mockApi.onWrite(() => ({ ...COORDINATION, leader: TEACHING.leader }));
    const title = G.edit.replace('{name}', COORDINATION.name);
    const dialog = await openDialog(pickName, title);
    fireEvent.click(await dialog.findByRole('radio', { name: /هدى سمير/ }));
    save();
    await waitFor(() => expect(sent()).toHaveLength(1));
    expect(sent()[0]).toEqual({
      method: 'PATCH',
      path: `/hr/departments/${COORDINATION.id}`,
      body: { leader_id: HUDA.id },
    });
  });

  it('the button leaves with the choice, and the focus goes to the departments', async () => {
    const led = { ...COORDINATION, leader: TEACHING.leader };
    mockApi.onWrite(() => {
      mockApi.answer('GET', '/hr/departments', { items: [TEACHING, led], without: 0 });
      return led;
    });
    const opener = await screen.findByRole('button', { name: pickName });
    opener.focus();
    const dialog = await openDialog(pickName, G.edit.replace('{name}', COORDINATION.name));
    fireEvent.click(await dialog.findByRole('radio', { name: /هدى سمير/ }));
    save();
    await waitFor(() => expect(opener.isConnected).toBe(false));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('region', { name: G.caption }));
  });

  it('the leader is taken away and the department switched off, in one save', async () => {
    mockApi.onWrite(() => ({ ...TEACHING, leader: null, active: false }));
    const dialog = await openDialog(editName, editName);
    expect(dialog.getByRole<HTMLInputElement>('radio', { name: /هدى سمير/ }).checked).toBe(true);
    fireEvent.click(dialog.getByRole('radio', { name: t.hr.picker.none }));
    fireEvent.click(dialog.getByRole('checkbox', { name: new RegExp(`^${G.dialog.active}`) }));
    save();
    await waitFor(() => expect(sent()).toHaveLength(1));
    expect(sent()[0]?.body).toEqual({ leader_id: null, active: false });
  });

  it('two at once: a name somebody else took is said under the name', async () => {
    mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'department_name_taken' })));
    await openDialog(editName, editName);
    typeName('المبيعات');
    save();
    expect(await screen.findByText(t.hr.staff.errors.department_name_taken)).toBeTruthy();
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: G.dialog.name }).value).toBe(
      'المبيعات',
    );
  });

  it('without a name nothing is sent', async () => {
    await openDialog(G.add, G.add);
    save();
    expect(await screen.findByText(t.common.required)).toBeTruthy();
    expect(sent()).toEqual([]);
  });
});
