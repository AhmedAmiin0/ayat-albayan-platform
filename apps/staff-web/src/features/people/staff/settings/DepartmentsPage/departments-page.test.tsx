import type { StaffDepartment } from '@ab/shared';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { DepartmentsPage } from '@/features/people/staff';
import { hrRequests, renderHr } from '@/features/people/staff/testing/hr-harness';
import { COORDINATION, HUDA, pageOf, TEACHING } from '@/features/people/staff/testing/people';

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

const G = t.hr.departments;
const stored = (...items: StaffDepartment[]) =>
  mockApi.answer('GET', '/hr/departments', { items, without: 0 });

describe('the departments for somebody without a right to the settings', () => {
  it('open with the staff rights alone, and a new one is saved', async () => {
    stored(TEACHING);
    mockApi.answer('GET', '/hr/staff', pageOf([HUDA]));
    mockApi.onWrite(() => {
      stored(TEACHING, COORDINATION);
      return COORDINATION;
    });
    renderHr(<DepartmentsPage />, { keys: ['staff.read', 'staff.write'] });
    expect(await screen.findByRole('table', { name: G.caption })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: G.add }));
    const dialog = within(screen.getByRole('dialog', { name: G.add }));
    fireEvent.change(dialog.getByRole('textbox', { name: G.dialog.name }), {
      target: { value: COORDINATION.name },
    });
    fireEvent.click(dialog.getByRole('button', { name: t.common.save }));
    expect(await screen.findByText(COORDINATION.name)).toBeTruthy();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(hrRequests(mockApi).some(({ path }) => path === '/hr/settings')).toBe(false);
  });

  it('staff.read alone reads them and changes nothing', async () => {
    stored(TEACHING);
    renderHr(<DepartmentsPage />, { keys: ['staff.read'] });
    expect(await screen.findByText(TEACHING.name)).toBeTruthy();
    expect(screen.queryByRole('button', { name: G.add })).toBeNull();
    expect(
      screen.queryByRole('button', { name: G.edit.replace('{name}', TEACHING.name) }),
    ).toBeNull();
  });

  it.each([
    ['while the part is off', { on: false }],
    ['without staff.read', { keys: ['staff.papers' as const, 'staff.write' as const] }],
  ])('%s it is «not found» and asks nothing', (_when, scene) => {
    renderHr(<DepartmentsPage />, scene);
    expect(screen.getByText(t.common.notFound)).toBeTruthy();
    expect(hrRequests(mockApi)).toEqual([]);
  });
});
