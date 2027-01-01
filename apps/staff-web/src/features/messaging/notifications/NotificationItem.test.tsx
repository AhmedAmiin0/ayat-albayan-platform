import { currentServerNow } from '@ab/client-core';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { mockCall, type CallHandler } from '@ab/testing/mock-call';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { NotificationItem } from './NotificationItem';
import { ITEM, READ_ITEM, renderWithClient, STUDENT_ID } from './notifications-test-kit';

const bellWrite = vi.fn<CallHandler>();
const navigate = vi.hoisted(() => vi.fn());
const role = vi.hoisted(() => ({ current: 'admin' }));
const me = vi.hoisted(() => () => ({ role: role.current }));
const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
const markRead = (body: object) => ({ method: 'POST', path: '/me/notifications/read', body });
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => navigate }));
vi.mock('@ab/web-kit/auth/me/me', async () => {
  const { pathKey } = await import('@ab/client-core');
  return {
    meQuery: { queryKey: pathKey('/auth/me'), queryFn: me, initialData: me, staleTime: Infinity },
  };
});

const row = (item = ITEM, onPick = vi.fn()) =>
  renderWithClient(
    <ul>
      <NotificationItem item={item} onPick={onPick} now={currentServerNow()} />
    </ul>,
  );

beforeEach(() => {
  mockApi.reset();
  mockApi.onWrite(bellWrite);
  bellWrite.mockReset();
  bellWrite.mockResolvedValue(undefined);
  navigate.mockReset();
  role.current = 'admin';
});

describe('NotificationItem', () => {
  it('shows title, body and time; an unread row says so to screen readers', () => {
    row();
    const button = screen.getByRole('button');
    expect(button.textContent).toContain(`${t.bell.unread}: ${ITEM.title}`);
    expect(screen.getByText(ITEM.body).getAttribute('dir')).toBe('auto');
    // A Latin name or message keeps its own direction: title and body are isolated.
    expect(screen.getByText(ITEM.title).closest('bdi')?.getAttribute('dir')).toBe('auto');
    expect(button.querySelector('time')?.getAttribute('dateTime')).toBe(ITEM.created_at);
  });

  it('click marks that row read, opens the mapped path for the role, and closes the panel', async () => {
    const onPick = vi.fn();
    row(ITEM, onPick);
    fireEvent.click(screen.getByRole('button'));
    await waitFor(() => expect(bellWrite).toHaveBeenCalledWith(markRead({ ids: [ITEM.id] })));
    expect(navigate).toHaveBeenCalledWith({ href: `/admin/students/${STUDENT_ID}` });
    expect(onPick).toHaveBeenCalled();
  });

  it('a kind this build does not know: its text shows, and a tap only marks it read', async () => {
    const onPick = vi.fn();
    row({ ...ITEM, kind: null }, onPick);
    fireEvent.click(screen.getByText(ITEM.body));
    await waitFor(() => expect(bellWrite).toHaveBeenCalledWith(markRead({ ids: [ITEM.id] })));
    expect(navigate).not.toHaveBeenCalled();
    expect(onPick).not.toHaveBeenCalled();
  });

  it('the kind decides the path (a teacher chat by its ref); a read row posts nothing', () => {
    role.current = 'teacher';
    const ref = `t_${'a'.repeat(43)}`;
    const msg = { ...READ_ITEM, kind: 'new_message' as const, data: { thread_ref: ref } };
    row(msg);
    fireEvent.click(screen.getByRole('button'));
    expect(navigate).toHaveBeenCalledWith({ href: `/teacher/chats/${ref}` });
    expect(bellWrite).not.toHaveBeenCalled();
    expect(screen.getByRole('button').textContent).not.toContain(t.bell.unread);
  });
});
