import { fireEvent, screen } from '@testing-library/react';
import { mockCall, type CallHandler } from '@ab/testing/mock-call';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { ITEM, page, READ_ITEM, renderWithClient } from '@/features/messaging/notifications/notifications-test-kit';
import { NotificationPanel } from '@/features/messaging/notifications/NotificationPanel';

const bellRead = vi.fn<CallHandler>();
const bellWrite = vi.fn<CallHandler>();
const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => vi.fn() }));
vi.mock('@ab/web-kit/auth/me/me', async () => {
  const { pathKey } = await import('@ab/client-core');
  return { meQuery: { queryKey: pathKey('/auth/me'), queryFn: () => ({ role: 'admin' }) } };
});

beforeEach(() => {
  mockApi.reset();
  mockApi.onRead(bellRead);
  mockApi.onWrite(bellWrite);
  bellRead.mockReset();
  bellWrite.mockReset();
  bellWrite.mockResolvedValue(undefined);
});


const pick = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

describe('NotificationPanel filter (docs/66 UX-R2-71)', () => {
  it('«غير المقروءة» keeps only the unread rows; «الكل» brings the rest back', async () => {
    bellRead.mockResolvedValue(page([ITEM, READ_ITEM]));
    renderWithClient(<NotificationPanel onPick={vi.fn()} />);
    expect(await screen.findByText(READ_ITEM.title)).toBeTruthy();
    pick(t.bell.filter.unread);
    expect(screen.getByText(ITEM.title)).toBeTruthy();
    expect(screen.queryByText(READ_ITEM.title)).toBeNull();
    pick(t.bell.filter.all);
    expect(screen.getByText(READ_ITEM.title)).toBeTruthy();
  });

  it('nothing unread says so as an empty state', async () => {
    bellRead.mockResolvedValue(page([READ_ITEM]));
    renderWithClient(<NotificationPanel onPick={vi.fn()} />);
    expect(await screen.findByText(READ_ITEM.title)).toBeTruthy();
    pick(t.bell.filter.unread);
    expect(screen.getByText(t.bell.emptyUnread)).toBeTruthy();
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
  });

  it('no notification at all hides the filter', async () => {
    bellRead.mockResolvedValue(page([]));
    renderWithClient(<NotificationPanel onPick={vi.fn()} />);
    expect(await screen.findByText(t.bell.empty)).toBeTruthy();
    expect(screen.queryByRole('group', { name: t.bell.filter.label })).toBeNull();
  });
});
