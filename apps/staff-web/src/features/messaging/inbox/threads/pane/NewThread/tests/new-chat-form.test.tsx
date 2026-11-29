import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { NewChatForm } from '@/features/messaging/inbox/threads/list/NewChatForm';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));
vi.mock('@ab/web-kit/lib/http/supabase', () => ({
  supabase: { auth: { getSession: async () => ({ data: { session: { access_token: 'x' } } }) } },
}));

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
});

describe('«محادثة جديدة» form', () => {
  it('opens a local Saudi number as E.164; a bad one is refused in words, nothing opens', () => {
    const onOpen = vi.fn();
    renderWithClient(<NewChatForm onOpen={onOpen} />);
    const box = screen.getByLabelText(t.inbox.newChat.phone);
    expect(box.getAttribute('dir')).toBe('ltr');
    // Unfolded by the head row's toggle (InboxPage.layout.test).
    expect(document.activeElement).toBe(box);
    fireEvent.change(box, { target: { value: 'abc' } });
    fireEvent.click(screen.getByRole('button', { name: t.inbox.newChat.open }));
    expect(screen.getByText(t.common.phoneErrors.not_a_number)).toBeTruthy();
    expect(onOpen).not.toHaveBeenCalled();
    fireEvent.change(box, { target: { value: '0501234567' } });
    fireEvent.click(screen.getByRole('button', { name: t.inbox.newChat.open }));
    expect(onOpen).toHaveBeenCalledWith('+966501234567');
    expect((box as HTMLInputElement).value).toBe('');
  });
});
