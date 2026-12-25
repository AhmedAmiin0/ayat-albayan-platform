import { aStaffMember } from '@ab/shared/testing';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { ApiError, t } from '@ab/web-kit';
import { askedOf, fileTitle, openFile, PERSON } from '@/features/people/staff/testing/file-host';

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

const F = t.hr.file;
const tabs = () => screen.getAllByRole('tab').map((tab) => tab.textContent);
const PAPERS_PATH = `GET /hr/staff/${PERSON.id}/papers`;

describe('the page of one person', () => {
  it('with both rights: the name, the details, and the contract beside the papers', async () => {
    openFile(mockApi);
    expect(await fileTitle()).toBeTruthy();
    await waitFor(() => expect(tabs()).toEqual([F.tabs.data, `${F.tabs.both}1`]));
  });

  it('staff.read alone: no papers, and no request for them', async () => {
    openFile(mockApi, { keys: ['staff.read'], tab: 'papers' });
    await fileTitle();
    expect(tabs()).toEqual([F.tabs.data, F.tabs.contract]);
    expect(screen.getByRole('heading', { name: F.tabs.contract })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: F.tabs.papers })).toBeNull();
    expect(askedOf(mockApi)).not.toContain(PAPERS_PATH);
  });

  it('staff.papers alone: the papers without a contract card', async () => {
    const { id, name } = PERSON;
    const file = aStaffMember().named(id, name).papersOnly().file();
    openFile(mockApi, { keys: ['staff.papers'], tab: 'papers', file });
    await fileTitle();
    await waitFor(() => expect(tabs()).toEqual([F.tabs.data, `${F.tabs.papers}1`]));
    expect(screen.getByRole('heading', { name: F.tabs.papers })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: F.tabs.contract })).toBeNull();
  });

  it('waits with a status, and a failed read can be tried again', async () => {
    openFile(mockApi);
    expect(screen.getByRole('status')).toBeTruthy();
    await fileTitle();
  });

  it('a failed read says so and can be tried again', async () => {
    mockApi.answer('GET', `/hr/staff/${PERSON.id}`, Promise.reject(new ApiError(500, {})));
    openFile(mockApi);
    expect(await screen.findByText(F.loadError)).toBeTruthy();
    mockApi.answer('GET', `/hr/staff/${PERSON.id}`, PERSON);
    fireEvent.click(screen.getByRole('button', { name: t.common.retry }));
    expect(await fileTitle()).toBeTruthy();
  });

  it('a foreign id is not found, and nothing can be tried again', async () => {
    const gone = new ApiError(404, { code: 'staff_not_found' });
    mockApi.answer('GET', `/hr/staff/${PERSON.id}`, Promise.reject(gone));
    openFile(mockApi);
    expect(await screen.findByText(t.common.notFound)).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.common.retry })).toBeNull();
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
  });

  it('off, or without a right: not found, and nothing is asked', () => {
    openFile(mockApi, { on: false });
    openFile(mockApi, { keys: ['users.read'] });
    expect(screen.getAllByText(t.common.notFound)).toHaveLength(2);
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
    expect(askedOf(mockApi)).toEqual([]);
  });
});
