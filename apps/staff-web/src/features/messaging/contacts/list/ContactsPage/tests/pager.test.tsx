import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { ContactsHost } from '@/features/messaging/contacts/testing/route-hosts';
import { answerList, crmCalls } from '@/features/messaging/contacts/testing/contacts-api';
import { renderContacts } from '@/features/messaging/contacts/testing/contacts-harness';
import { aRow, NOW } from '@/features/messaging/contacts/testing/contacts-fixture';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/contacts/testing/fake-link')).FakeLink,
  useNavigate: () => vi.fn(),
}));

afterEach(() => mockApi.reset());

const rows = (from: number) => Array.from({ length: 25 }, (_, i) => aRow(from + i));

describe('keyset pages', () => {
  it('«عرض 1–25 من 40»; next sends the cursor, previous reads the first page again', async () => {
    answerList(mockApi, { rows: null });
    mockApi.onRead((r) =>
      r.path.includes('cursor=k2')
        ? { items: [aRow(26)], next_cursor: null, server_now: NOW }
        : { items: rows(1), next_cursor: 'k2', server_now: NOW },
    );
    renderContacts(<ContactsHost base="admin" />);
    expect(await screen.findByText('عرض 1–25 من 40')).toBeTruthy();
    const prev = screen.getByRole('button', { name: t.common.prevPage });
    expect(prev.hasAttribute('disabled')).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: t.common.nextPage }));
    expect(await screen.findByText('عرض 26–26 من 40')).toBeTruthy();
    expect(crmCalls(mockApi)).toContainEqual(expect.stringContaining('cursor=k2'));
    expect(screen.getByRole('button', { name: t.common.nextPage }).hasAttribute('disabled')).toBe(
      true,
    );
    fireEvent.click(screen.getByRole('button', { name: t.common.prevPage }));
    expect(await screen.findByText('عرض 1–25 من 40')).toBeTruthy();
  });

  it('a filter starts again from the first page', async () => {
    answerList(mockApi, { next: 'k2', rows: rows(1) });
    renderContacts(<ContactsHost base="admin" />);
    await screen.findByText('جهة 1');
    fireEvent.click(screen.getByRole('button', { name: t.common.nextPage }));
    await waitFor(() =>
      expect(crmCalls(mockApi)).toContainEqual(expect.stringContaining('cursor=k2')),
    );
    fireEvent.change(screen.getByRole('searchbox', { name: t.crm.contacts.web.list.search }), {
      target: { value: 'سلمى' },
    });
    await waitFor(() => expect(crmCalls(mockApi)).toContainEqual(expect.stringContaining('q=')));
    expect(crmCalls(mockApi).filter((c) => c.includes('q=') && c.includes('cursor='))).toEqual([]);
  });
});
