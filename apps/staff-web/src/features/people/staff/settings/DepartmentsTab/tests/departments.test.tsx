import type { StaffDepartments } from '@ab/shared';
import { screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { ApiError, t } from '@ab/web-kit';
import { COORDINATION, TEACHING } from '@/features/people/staff/testing/people';
import { FILE_ON, openSettings } from '@/features/people/staff/testing/settings-host';
import type { SettingsScene } from '@/features/people/staff/testing/settings-host';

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
const open = async (view: StaffDepartments, scene: SettingsScene = {}) => {
  mockApi.answer('GET', '/hr/paper-kinds', { items: [] });
  mockApi.answer('GET', '/hr/departments', view);
  await openSettings(mockApi, { stored: FILE_ON, tab: 'departments', ...scene });
};
const rowOf = async (name: string) => {
  const row = (await screen.findByText(name)).closest('tr');
  if (!row) throw new Error(`no row of ${name}`);
  return within(row);
};
const chooseName = G.pickLeaderOf.replace('{name}', COORDINATION.name);

describe('the departments (board SetDepartments)', () => {
  it('a row names its leader and counts its people', async () => {
    await open({ items: [TEACHING, COORDINATION], without: 0 });
    expect(await screen.findByRole('table', { name: G.caption })).toBeTruthy();
    const teaching = await rowOf('التدريس');
    expect(teaching.getByText('هدى سمير')).toBeTruthy();
    expect(teaching.getByText('6 موظفين')).toBeTruthy();
    const empty = await rowOf('تنسيق الحلقات');
    expect(empty.getByText(G.nobody)).toBeTruthy();
    expect(empty.getByRole('button', { name: chooseName })).toBeTruthy();
  });

  it.each([
    [1, 'موظف واحد'],
    [2, 'موظفان'],
    [11, '11 موظفًا'],
  ])('%i people read «%s»', async (people, words) => {
    await open({ items: [{ ...TEACHING, people }], without: 0 });
    expect((await rowOf('التدريس')).getByText(words)).toBeTruthy();
  });

  it('one that is switched off stays in the list, marked', async () => {
    await open({ items: [{ ...TEACHING, active: false }], without: 0 });
    expect((await rowOf('التدريس')).getByText(G.off)).toBeTruthy();
  });

  it('people without a department are counted, with the way to them', async () => {
    await open({ items: [TEACHING], without: 3 });
    expect(await screen.findByText(G.without.replace('{n}', '3'))).toBeTruthy();
    expect(screen.getByRole('link', { name: G.assign }).getAttribute('href')).toBe(
      '/admin/staff?department=none',
    );
  });

  it('everybody has a department: no such line', async () => {
    await open({ items: [TEACHING], without: 0 });
    await rowOf('التدريس');
    expect(screen.queryByText(G.without.replace('{n}', '0'))).toBeNull();
    expect(screen.queryByRole('link', { name: G.assign })).toBeNull();
  });

  it('settings.read alone reads the table and changes nothing', async () => {
    await open({ items: [TEACHING, COORDINATION], without: 2 }, { keys: ['settings.read'] });
    expect((await rowOf('تنسيق الحلقات')).getByText(G.noLeader)).toBeTruthy();
    expect(screen.queryByRole('button', { name: G.add })).toBeNull();
    expect(screen.queryByRole('button', { name: G.edit.replace('{name}', 'التدريس') })).toBeNull();
    expect(screen.queryByRole('link', { name: G.assign })).toBeNull();
    expect(screen.getByText(G.without.replace('{n}', '2'))).toBeTruthy();
  });

  it.each([0, 7])('no department yet and %i people: it says what to do first', async (without) => {
    await open({ items: [], without });
    expect(await screen.findByText(G.empty)).toBeTruthy();
    expect(screen.getByText(G.emptyHint)).toBeTruthy();
    expect(screen.getByRole('button', { name: G.add })).toBeTruthy();
    expect(screen.queryByRole('link', { name: G.assign })).toBeNull();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('a failed read says so', async () => {
    mockApi.onRead((request) =>
      request.path === '/hr/departments' ? Promise.reject(new ApiError(500, {})) : undefined,
    );
    mockApi.answer('GET', '/hr/paper-kinds', { items: [] });
    await openSettings(mockApi, { stored: FILE_ON, tab: 'departments' });
    expect(await screen.findByText(G.loadError)).toBeTruthy();
  });
});
