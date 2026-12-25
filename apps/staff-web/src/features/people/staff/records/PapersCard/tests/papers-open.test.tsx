import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import {
  fileTitle,
  IDENTITY,
  openFile,
  PERSON,
  sentOf,
} from '@/features/people/staff/testing/file-host';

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

const P = t.hr.file.papers;
const URL_NOW = 'https://files.test/identity?once=1';
const PATH = `/hr/staff/${PERSON.id}/papers/${IDENTITY.id}/open`;
const name = P.openOf.replace('{name}', 'الهوية');

function aTab() {
  const tab = { opener: window, location: { href: '' }, close: vi.fn() };
  vi.spyOn(window, 'open').mockReturnValue(tab as unknown as Window);
  return tab;
}
async function openPaper() {
  openFile(mockApi, { tab: 'papers' });
  await fileTitle();
  fireEvent.click(await screen.findByRole('button', { name }));
}

describe('opening a paper', () => {
  afterEach(() => vi.restoreAllMocks());

  it('goes to a new tab, and is asked for again each time', async () => {
    const tab = aTab();
    mockApi.onWrite(() => ({ url: URL_NOW }));
    await openPaper();
    await waitFor(() => expect(tab.location.href).toBe(URL_NOW));
    expect(tab.opener).toBeNull();
    fireEvent.click(screen.getByRole('button', { name }));
    await waitFor(() => expect(sentOf(mockApi).map(({ path }) => path)).toEqual([PATH, PATH]));
    expect(document.body.innerHTML).not.toContain(URL_NOW);
  });

  it('when it cannot be had the empty tab closes and the page says so', async () => {
    const tab = aTab();
    mockApi.onWrite(() => Promise.reject(new Error('down')));
    await openPaper();
    expect(await screen.findByText(P.openFailed)).toBeTruthy();
    expect(tab.close).toHaveBeenCalled();
  });
});
