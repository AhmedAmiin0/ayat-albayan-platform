import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { askedOf, fileTitle, openFile, PERSON } from '@/features/people/staff/testing/file-host';
import { askedPages, openList } from '@/features/people/staff/testing/list-host';
import { hangUp, joined, tell } from '@/features/people/staff/testing/live';
import { HUDA, NOURA, pageOf } from '@/features/people/staff/testing/people';
import { FILE_ON, openSettings } from '@/features/people/staff/testing/settings-host';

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

describe('what somebody else changes shows on the open page (docs/81-hr-plan.md)', () => {
  it('the list asks again, and shows who was added', async () => {
    let people = [HUDA];
    openList(mockApi, { pages: () => pageOf(people) });
    await screen.findByRole('link', { name: HUDA.name });
    people = [HUDA, NOURA];
    await tell();
    expect(await screen.findByRole('link', { name: NOURA.name })).toBeTruthy();
    expect(askedPages(mockApi)).toEqual([{}, {}]);
    expect(joined()).toEqual(['hr:staff']);
  });

  it('an open file is read again', async () => {
    const store = openFile(mockApi);
    await fileTitle();
    store.file = { ...PERSON, name: 'نورة سالم أحمد' };
    await tell();
    expect(await fileTitle('نورة سالم أحمد')).toBeTruthy();
    expect(askedOf(mockApi).filter((asked) => asked === `GET /hr/staff/${PERSON.id}`)).toHaveLength(
      2,
    );
  });

  it('the departments of the settings count again', async () => {
    mockApi.answer('GET', '/hr/paper-kinds', { items: [] });
    mockApi.answer('GET', '/hr/departments', { items: [], without: 0 });
    await openSettings(mockApi, { stored: FILE_ON, tab: 'departments' });
    await screen.findByText(t.hr.departments.empty);
    const item = { id: HUDA.id, name: 'قسم جديد', leader: null, position: 1, active: true };
    mockApi.answer('GET', '/hr/departments', {
      items: [{ ...item, people: 1, faces: [] }],
      without: 0,
    });
    await tell();
    expect(await screen.findByText('قسم جديد')).toBeTruthy();
  });

  it('who may not hear of it joins nothing: the settings alone, or the part off', async () => {
    mockApi.answer('GET', '/hr/paper-kinds', { items: [] });
    mockApi.answer('GET', '/hr/departments', { items: [], without: 0 });
    await openSettings(mockApi, { stored: FILE_ON, keys: ['settings.read'] });
    openList(mockApi, { on: false });
    await screen.findByText(t.common.notFound);
    expect(joined()).toEqual([]);
  });
});
