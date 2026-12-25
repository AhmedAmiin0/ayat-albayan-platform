import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { openList } from '@/features/people/staff/testing/list-host';
import { CANDIDATES, HUDA, NOURA } from '@/features/people/staff/testing/people';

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
const FILE = { id: NOURA.id, name: NOURA.name };
const [first, second, third] = CANDIDATES;
/** The second one may be the person of a file that was made by name. */
const PEOPLE = CANDIDATES.map((one) => ({
  ...one,
  same_name_file: one === second ? FILE : null,
}));
const addName = (n: number) => ({ name: E.submit.replace('{n}', String(n)) });

async function openDialog() {
  openList(mockApi, { pages: [HUDA], candidates: PEOPLE });
  const button = t.hr.list.addExisting.replace('{n}', String(PEOPLE.length));
  fireEvent.click(await screen.findByRole('button', { name: button }));
  const dialog = within(screen.getByRole('dialog', { name: E.title }));
  const boxOf = (name = '') =>
    dialog.getByRole<HTMLInputElement>('checkbox', { name: new RegExp(name) });
  return { dialog, boxOf };
}

describe('somebody who may have a file already', () => {
  it('is marked with a way to that file, and not chosen at first', async () => {
    const { dialog, boxOf } = await openDialog();
    const link = dialog.getByRole('link');
    expect(link.textContent).toBe(E.mayHaveFile.replace('{name}', FILE.name));
    expect(link.getAttribute('href')).toBe(`/admin/staff/${FILE.id}`);
    expect(link.closest('li')?.textContent).toContain(second?.name);
    expect([first, second, third].map((one) => boxOf(one?.name).checked)).toEqual([
      true,
      false,
      true,
    ]);
  });

  it('«all» says it leaves them out, and does', async () => {
    const { dialog, boxOf } = await openDialog();
    expect(boxOf(E.all).checked).toBe(true);
    expect(dialog.getByText(E.allHint)).toBeTruthy();
    fireEvent.click(boxOf(E.all));
    fireEvent.click(boxOf(E.all));
    expect(boxOf(second?.name).checked).toBe(false);
    expect(dialog.getByRole('button', addName(2))).toBeTruthy();
  });

  it('can still be chosen by hand: two people may share a name', async () => {
    mockApi.onWrite(() => ({ added: [HUDA.id], skipped: [] }));
    const { dialog, boxOf } = await openDialog();
    fireEvent.click(boxOf(second?.name));
    fireEvent.click(dialog.getByRole('button', addName(3)));
    expect(await dialog.findByText('أُضيف شخص واحد')).toBeTruthy();
    expect(mockApi.writes()[0]?.body).toMatchObject({
      people: [{}, { teacher_id: second?.teacher_id, profile_id: second?.profile_id }, {}],
    });
  });
});
