import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { studentListItemFixture } from '@ab/shared/testing';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { type Me, meQuery } from '@/features/people/auth';
import { StudentRowActions } from './StudentRowActions';

vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));

const PHONE = '+966500000008';
const ROW = studentListItemFixture({ id: 's1', guardian_name: 'أم جود', guardian_phone: PHONE });
const CHAT = t.inbox.openThread.replace('{name}', 'أم جود');
const WHATSAPP = t.students.whatsappTo.replace('{name}', 'أم جود');

function show(permissions: Me['permissions']) {
  const client = new QueryClient();
  const me: Me = { id: 'u1', email: null, role: 'admin', permissions };
  client.setQueryData(meQuery.queryKey, me);
  const onOpen = vi.fn();
  render(
    <QueryClientProvider client={client}>
      <StudentRowActions row={ROW} onOpen={onOpen} />
    </QueryClientProvider>,
  );
  return onOpen;
}

describe('StudentRowActions', () => {
  it('the chat icon opens the family’s chat in the platform; WhatsApp comes after it', () => {
    show(['inbox.read']);
    const links = screen.getAllByRole('link');
    expect(links.map((a) => a.getAttribute('aria-label'))).toEqual([CHAT, WHATSAPP]);
    const inbox = `/admin/inbox?page=1&phone=${encodeURIComponent(PHONE)}`;
    expect(links[0]?.getAttribute('href')).toBe(inbox);
    expect(links[1]?.getAttribute('href')).toBe('https://wa.me/966500000008');
  });

  it('without inbox.read only WhatsApp stays', () => {
    show([]);
    expect(screen.getAllByRole('link').map((a) => a.getAttribute('aria-label'))).toEqual([
      WHATSAPP,
    ]);
  });

  it('the chat link does not open the profile', () => {
    const onOpen = show(['inbox.read']);
    fireEvent.click(screen.getByRole('link', { name: CHAT }));
    expect(onOpen).not.toHaveBeenCalled();
  });
});
