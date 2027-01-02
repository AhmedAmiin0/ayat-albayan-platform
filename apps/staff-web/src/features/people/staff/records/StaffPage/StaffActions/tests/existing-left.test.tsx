import type { StaffCandidate } from '@ab/shared';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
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
/** She left the academy, or her login is switched off. */
const LEFT = CANDIDATES.slice(2).map((one) => ({ ...one, active: false }));
const ONE_LEFT = [...CANDIDATES.slice(0, 2), ...LEFT];

async function openDialog(candidates: StaffCandidate[]) {
  openList(mockApi, { pages: [HUDA], candidates });
  const button = t.hr.list.addExisting.replace('{n}', String(candidates.length));
  fireEvent.click(await screen.findByRole('button', { name: button }));
  return within(screen.getByRole('dialog', { name: E.title }));
}
const boxOf = (dialog: Awaited<ReturnType<typeof openDialog>>, name: string) =>
  dialog.getByRole<HTMLInputElement>('checkbox', { name: new RegExp(name) });
const addName = (n: number) => ({ name: E.submit.replace('{n}', String(n)) });

describe('adding those the academy already knows, when some do not work there now', () => {
  it('marks them and does not choose them at first', async () => {
    const dialog = await openDialog(ONE_LEFT);
    expect(boxOf(dialog, 'سارة حسن').checked).toBe(false);
    expect(dialog.getAllByText(new RegExp(E.inactive))).toHaveLength(1);
    expect(boxOf(dialog, 'سارة حسن').closest('label')?.textContent).toContain(E.inactive);
    expect(dialog.getByRole('button', addName(2))).toBeTruthy();
  });

  it('«all» says it leaves them out, and does', async () => {
    const dialog = await openDialog(ONE_LEFT);
    const all = boxOf(dialog, E.all);
    expect(all.checked).toBe(true);
    expect(dialog.getByText(E.allHint)).toBeTruthy();
    fireEvent.click(all);
    expect(dialog.getByRole('button', addName(0))).toBeTruthy();
    fireEvent.click(all);
    expect(dialog.getByRole('button', addName(2))).toBeTruthy();
    expect(boxOf(dialog, 'سارة حسن').checked).toBe(false);
  });

  it('one of them can still be chosen by hand, and stays chosen under «all»', async () => {
    mockApi.onWrite(() => ({ added: [HUDA.id], skipped: [] }));
    const dialog = await openDialog(ONE_LEFT);
    fireEvent.click(boxOf(dialog, 'سارة حسن'));
    fireEvent.click(boxOf(dialog, 'عمر خالد'));
    expect(boxOf(dialog, E.all).checked).toBe(false);
    fireEvent.click(boxOf(dialog, E.all));
    fireEvent.click(dialog.getByRole('button', addName(3)));
    expect(await dialog.findByText('أُضيف شخص واحد')).toBeTruthy();
    expect(mockApi.writes()[0]?.body).toMatchObject({
      people: [{}, {}, { profile_id: LEFT[0]?.profile_id }],
    });
  });

  it('nobody who works there is left: «all» has nobody to take, so it is not shown', async () => {
    const dialog = await openDialog(LEFT);
    expect(dialog.queryByRole('checkbox', { name: new RegExp(E.all) })).toBeNull();
    expect(dialog.getByRole<HTMLButtonElement>('button', addName(0)).disabled).toBe(true);
  });
});

describe('while they are being added', () => {
  it('the dialog stays, so that who was left out is not missed', async () => {
    let answer: (result: object) => void = () => undefined;
    mockApi.onWrite(() => new Promise<object>((resolve) => (answer = resolve)));
    const dialog = await openDialog(CANDIDATES);
    fireEvent.click(dialog.getByRole('button', addName(3)));
    const cancel = () => dialog.queryByRole<HTMLButtonElement>('button', { name: t.common.cancel });
    await waitFor(() => expect(cancel()?.disabled).toBe(true));
    fireEvent.keyDown(document, { key: 'Escape' });
    fireEvent.click(dialog.getByRole('button', { name: t.common.close }));
    answer({ added: [HUDA.id], skipped: [] });
    expect(await dialog.findByText('أُضيف شخص واحد')).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
