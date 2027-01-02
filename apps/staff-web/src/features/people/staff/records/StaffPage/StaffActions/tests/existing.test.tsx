import type { StaffCandidate } from '@ab/shared';
import { STAFF_IMPORT_MAX } from '@ab/shared';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { ApiError, t } from '@ab/web-kit';
import { openList } from '@/features/people/staff/testing/list-host';
import { CANDIDATES, HUDA } from '@/features/people/staff/testing/people';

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

const E = t.hr.existing;
const sentPeople = () =>
  mockApi.writes().map(({ path, body }) => ({ path, ...(body as { people: object[] }) }));
const addName = (n: number) => E.submit.replace('{n}', String(n));

async function openDialog(candidates: StaffCandidate[] = CANDIDATES) {
  openList(mockApi, { pages: [HUDA], candidates });
  const button = t.hr.list.addExisting.replace('{n}', String(candidates.length));
  fireEvent.click(await screen.findByRole('button', { name: button }));
  return within(screen.getByRole('dialog', { name: E.title }));
}

describe('adding those the academy already knows', () => {
  it('everybody is chosen at first; only those left chosen are sent', async () => {
    mockApi.onWrite(() => ({ added: [HUDA.id], skipped: [] }));
    const dialog = await openDialog();
    expect(dialog.getByText(E.intro)).toBeTruthy();
    fireEvent.click(dialog.getByRole('checkbox', { name: /سارة حسن/ }));
    fireEvent.click(dialog.getByRole('button', { name: addName(2) }));
    expect(await dialog.findByText('أُضيف شخص واحد')).toBeTruthy();
    const [first, second] = CANDIDATES;
    expect(sentPeople()).toEqual([
      {
        path: '/hr/staff/import',
        people: [
          { teacher_id: first?.teacher_id },
          { teacher_id: second?.teacher_id, profile_id: second?.profile_id },
        ],
      },
    ]);
  });

  it('those left out are named, each with the reason; the rest went in', async () => {
    const [first] = CANDIDATES;
    mockApi.onWrite(() => ({
      added: [HUDA.id, HUDA.id],
      skipped: [
        {
          teacher_id: first?.teacher_id ?? null,
          profile_id: null,
          reason: 'already_there',
        },
      ],
    }));
    const dialog = await openDialog();
    fireEvent.click(dialog.getByRole('button', { name: addName(3) }));
    expect(await dialog.findByText('أُضيف شخصان')).toBeTruthy();
    const row = dialog.getByText(/^عمر خالد/).closest('li');
    expect(row?.textContent).toContain(t.hr.staff.importSkips.already_there);
    expect(dialog.queryByRole('button', { name: t.common.cancel })).toBeNull();
    const [, close] = dialog.getAllByRole('button', { name: t.common.close });
    if (close) fireEvent.click(close);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('nobody chosen cannot be sent; «all» takes everybody back', async () => {
    const dialog = await openDialog();
    const all = dialog.getByRole<HTMLInputElement>('checkbox', { name: E.all });
    fireEvent.click(all);
    expect(dialog.getByRole<HTMLButtonElement>('button', { name: addName(0) }).disabled).toBe(true);
    fireEvent.click(all);
    expect(dialog.getByRole<HTMLButtonElement>('button', { name: addName(3) }).disabled).toBe(
      false,
    );
  });

  it('more than one request holds go in turns', async () => {
    const [first] = CANDIDATES;
    const many = Array.from({ length: STAFF_IMPORT_MAX + 1 }, (_, i) => ({
      ...first,
      teacher_id: `f5000000-0000-4000-8000-${String(i).padStart(12, '0')}`,
    })) as StaffCandidate[];
    mockApi.onWrite(() => ({ added: [], skipped: [] }));
    const dialog = await openDialog(many);
    expect(dialog.getByText(E.atOnce.replace('{n}', String(STAFF_IMPORT_MAX)))).toBeTruthy();
    fireEvent.click(dialog.getByRole('button', { name: addName(STAFF_IMPORT_MAX) }));
    expect(await dialog.findByText(E.nobodyAdded)).toBeTruthy();
    expect(sentPeople()[0]?.people).toHaveLength(STAFF_IMPORT_MAX);
  });

  it('a failed save says so and keeps who was chosen', async () => {
    mockApi.onWrite(() => Promise.reject(new ApiError(500, {})));
    const dialog = await openDialog();
    fireEvent.click(dialog.getByRole('checkbox', { name: /سارة حسن/ }));
    fireEvent.click(dialog.getByRole('button', { name: addName(2) }));
    expect(await dialog.findByText(t.hr.settingsPage.saveError)).toBeTruthy();
    await waitFor(() => expect(dialog.getByRole('button', { name: addName(2) })).toBeTruthy());
  });

  it('says what came out as soon as the server answers, before the lists are read again', async () => {
    mockApi.onWrite(() => ({ added: [HUDA.id], skipped: [] }));
    const dialog = await openDialog();
    mockApi.answer('GET', '/hr/departments', new Promise(() => undefined));
    mockApi.answer('GET', '/hr/staff/candidates', { items: [] });
    fireEvent.click(dialog.getByRole('button', { name: addName(3) }));
    expect(await dialog.findByText('أُضيف شخص واحد')).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('nobody left to add: no button', async () => {
    openList(mockApi, { pages: [HUDA] });
    await screen.findByRole('link', { name: HUDA.name });
    expect(screen.queryByRole('button', { name: /^أضف الموجودين/ })).toBeNull();
  });
});
