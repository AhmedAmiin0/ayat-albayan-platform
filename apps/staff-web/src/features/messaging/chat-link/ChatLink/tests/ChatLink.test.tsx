import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { type Me, meQuery } from '@/features/people/auth';
import { ChatLink } from '@/features/messaging/chat-link/ChatLink/ChatLink';
import type { ChatLinkProps } from '@/features/messaging/chat-link/ChatLink/ChatLink.types';

vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));

const PHONE = '+966500000007';
const HREF = `/admin/inbox?page=1&phone=${encodeURIComponent(PHONE)}`;
const ALL: Me = { id: 'u1', email: null, role: 'admin', permissions: ['inbox.read'] };

function show(props: Partial<ChatLinkProps> = {}, me: Me = ALL) {
  const client = new QueryClient();
  client.setQueryData(meQuery.queryKey, me);
  render(
    <QueryClientProvider client={client}>
      <ChatLink phone={PHONE} label="chat" {...props} />
    </QueryClientProvider>,
  );
}

describe('ChatLink', () => {
  it('icon: opens the chat inside the platform, named for the person', () => {
    show();
    expect(screen.getByRole('link', { name: 'chat' }).getAttribute('href')).toBe(HREF);
  });

  it('text: shows «فتح المحادثة» and the same address', () => {
    show({ variant: 'text' });
    const link = screen.getByRole('link', { name: 'chat' });
    expect(link.textContent).toBe(t.inbox.share.openChat);
    expect(link.getAttribute('href')).toBe(HREF);
  });

  it('the sales tree opens its own inbox', () => {
    show({ sales: true });
    const href = screen.getByRole('link', { name: 'chat' }).getAttribute('href');
    expect(href).toBe(HREF.replace('/admin/', '/sales/'));
  });

  it.each([null, undefined, ''])('no phone (%s): no link', (phone) => {
    show({ phone });
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('without inbox.read: no link', () => {
    show({}, { ...ALL, permissions: ['students.read'] });
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('a teacher never gets it, even holding inbox.read', () => {
    show({}, { ...ALL, role: 'teacher' });
    expect(screen.queryByRole('link')).toBeNull();
  });
});
