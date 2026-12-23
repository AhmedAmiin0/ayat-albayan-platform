import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { timesInText } from '@/features/messaging/inbox/format';
import { detail, PHONE } from '@/features/messaging/inbox/testing/inbox-fixture';
import { InboxModeContext } from '@/features/messaging/inbox/shared/mode';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { ThreadPane } from './ThreadPane';
import { byPath, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({ permissions: [], can: () => true }),
}));

describe('ThreadHeaderPhone at 375px, a sales lead (W3)', () => {
  beforeEach(() => {
    // Every max-width query matches: a 375px window, whatever breakpoint the chat switches at.
    const query = (media: string) => ({
      matches: media.startsWith('(max-width'),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    vi.stubGlobal('matchMedia', vi.fn(query));
    routeFetch(apiFetch, [
      ['/threads/%2B966501234567', detail([])],
      ['/messaging/templates', []],
    ]);
    renderWithClient(
      <InboxModeContext.Provider value="sales">
        <ThreadPane phone={PHONE} listSearch={{ page: 1 }} />
      </InboxModeContext.Provider>,
    );
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    apiFetch.mockReset();
  });

  it('the action is an icon plus «المزيد» only: no visible text beside the name', async () => {
    const h2 = await screen.findByRole('heading', { level: 2 });
    const header = h2.closest('header');
    if (!header) throw new Error('no header');
    const register = within(header).getByRole('button', { name: t.inbox.registerNew });
    const more = within(header).getByRole('button', { name: t.common.more });
    expect(register.textContent).toBe('');
    expect(more.textContent).toBe('');
    expect(within(header).queryByText(t.inbox.registerNew)).toBeNull();
    fireEvent.click(more);
    expect(within(header).getByRole('button', { name: t.registrationCheck.action })).toBeTruthy();
  });

  it('the h2 is not covered: its box takes the free space, truncates, and the actions keep their size', async () => {
    const h2 = await screen.findByRole('heading', { level: 2 });
    expect(h2.className).toContain('truncate');
    expect(h2.parentElement?.className).toContain('flex-1');
    expect(h2.parentElement?.className).toContain('min-w-0');
    const actions = screen.getByRole('button', { name: t.inbox.registerNew }).closest('span');
    expect(actions?.className).toContain('shrink-0');
    expect(screen.getByTestId('phone-chat')).toBeTruthy();
  });

  it('the chip row ends with the times’ city, like the wide header (principle 7)', async () => {
    const h2 = await screen.findByRole('heading', { level: 2 });
    const chips = h2.closest('header')?.lastElementChild;
    expect(chips?.lastElementChild?.textContent).toBe(timesInText());
  });

  it('below 640px the name gets the room: no avatar, «نسخ الرقم» moves into «المزيد»', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const h2 = await screen.findByRole('heading', { level: 2 });
    const header = h2.closest('header');
    if (!header) throw new Error('no header');
    const row = h2.parentElement?.parentElement;
    expect(row?.querySelector('span[aria-hidden="true"]')?.className).toContain('max-sm:hidden');
    const name = t.inbox.copy.phone;
    const copies = within(header).getAllByRole('button', { name, hidden: true });
    const [inRow, inMenu] = copies;
    expect(inRow?.className).toContain('max-sm:hidden');
    expect(inMenu?.className.split(' ')).not.toContain('max-sm:hidden');
    fireEvent.click(within(header).getByRole('button', { name: t.common.more }));
    if (inMenu) fireEvent.click(inMenu);
    expect(writeText).toHaveBeenCalledWith(PHONE);
    expect(await screen.findByText(t.inbox.copy.done)).toBeTruthy();
  });
});
