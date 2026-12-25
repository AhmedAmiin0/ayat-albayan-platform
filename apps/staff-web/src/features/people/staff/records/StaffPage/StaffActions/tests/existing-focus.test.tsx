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
const addExisting = (n: number) => t.hr.list.addExisting.replace('{n}', String(n));

/** The dialog, opened and sent from the keyboard; `left` is who the list still holds then. */
async function addAll(left: typeof CANDIDATES) {
  openList(mockApi, { pages: [HUDA], candidates: CANDIDATES });
  mockApi.onWrite(() => {
    mockApi.answer('GET', '/hr/staff/candidates', { items: left });
    return { added: [HUDA.id], skipped: [] };
  });
  const opener = await screen.findByRole('button', { name: addExisting(CANDIDATES.length) });
  opener.focus();
  fireEvent.click(opener);
  const dialog = within(screen.getByRole('dialog', { name: E.title }));
  const send = dialog.getByRole('button', { name: E.submit.replace('{n}', '3') });
  send.focus();
  fireEvent.click(send);
  return dialog.findByText('أُضيف شخص واحد');
}
const close = () => fireEvent.keyDown(document, { key: 'Escape' });

describe('the keyboard’s place while the known people are added', () => {
  it('is on what came out as soon as it shows', async () => {
    const said = await addAll([]);
    expect(document.activeElement).toBe(said);
  });

  it('is the name of the page once the dialog closes and its button has left', async () => {
    await addAll([]);
    await waitFor(() => expect(screen.queryByText(addExisting(3))).toBeNull());
    close();
    const title = screen.getByRole('heading', { level: 1 });
    await waitFor(() => expect(document.activeElement?.contains(title)).toBe(true));
    expect(document.activeElement).not.toBe(document.body);
  });

  it('is the button again while somebody is left to add', async () => {
    await addAll(CANDIDATES.slice(0, 1));
    await screen.findByText(addExisting(1));
    close();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: addExisting(1) }));
  });
});
