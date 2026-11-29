import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { template } from '@/features/messaging/inbox/testing/inbox-fixture';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { meQuery, type Me, t } from '@ab/web-kit';
import { AuthorTemplatesPage } from './AuthorTemplatesPage';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const S = t.templates.author;
const ME = 'a0000000-0000-4000-8000-000000000001';
const OTHER = 'a0000000-0000-4000-8000-000000000002';
const chat = { line: 'chat' as const, sales_starter: true };
const ROWS = [
  template({ ...chat, key: 'offer_a', status: 'pending', created_by: ME }),
  template({
    ...chat,
    key: 'offer_b',
    status: 'rejected',
    last_error: 'INVALID_FORMAT',
    created_by: ME,
  }),
  template({ ...chat, key: 'lesson_reminder', status: 'approved', created_by: ME }),
  template({ ...chat, key: 'offer_c', status: 'approved', created_by: ME }),
  template({ ...chat, key: 'offer_theirs', status: 'approved', created_by: OTHER }),
  template({ ...chat, key: 'offer_seeded', status: 'approved', created_by: null }),
];
const editFor = (key: string) =>
  screen.queryByRole('button', { name: t.templates.edit.openFor.replace('{name}', key) });

/** Signed in as `me` (the author of the offer_* rows but offer_theirs). */
function renderSignedIn() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const me: Me = { id: ME, email: null, role: 'sales', permissions: ['templates.author'] };
  client.setQueryData(meQuery.queryKey, me);
  render(
    <QueryClientProvider client={client}>
      <AuthorTemplatesPage />
    </QueryClientProvider>,
  );
}

afterEach(() => {
  mockApi.reset('read');
  mockApi.reset('write');
});

describe('AuthorTemplatesPage', () => {
  it("shows each status, Meta's reason, and «تعديل» only on the author's own editable ones", async () => {
    mockApi.onRead(() => ROWS);
    renderSignedIn();
    expect(await screen.findByText('offer_a')).toBeTruthy();
    expect(screen.getByText(S.status.pending)).toBeTruthy();
    expect(screen.getByText(S.status.rejected)).toBeTruthy();
    expect(screen.getByText(S.rejectedReason.replace('{reason}', 'INVALID_FORMAT'))).toBeTruthy();
    expect(screen.getAllByText(S.status.approved)).toHaveLength(4);
    expect(editFor('offer_a')).toBeNull();
    expect(editFor('offer_b')).toBeTruthy();
    expect(editFor('lesson_reminder')).toBeNull();
    expect(editFor('offer_c')).toBeTruthy();
    expect(editFor('offer_theirs')).toBeNull();
    expect(editFor('offer_seeded')).toBeNull();
    expect(screen.getByText(S.codeBound)).toBeTruthy();
  });

  it('«قالب جديد» picks MARKETING for an offer and sends it to the author route', async () => {
    mockApi.onRead(() => []);
    renderWithClient(<AuthorTemplatesPage />);
    fireEvent.click(screen.getByRole('button', { name: S.new }));
    fireEvent.change(screen.getByLabelText(t.templates.create.body), {
      target: { value: 'خصم خاص هذا الأسبوع' },
    });
    expect(screen.getByLabelText<HTMLSelectElement>(t.templates.create.category).value).toBe(
      'marketing',
    );
    mockApi.onWrite(() => template({ ...chat, key: 'tpl_x', status: 'pending' }));
    fireEvent.click(screen.getByRole('button', { name: S.submit }));
    await waitFor(() =>
      expect(mockApi.writes()).toContainEqual({
        method: 'POST',
        path: '/messaging/templates/authored',
        body: expect.objectContaining({
          key: null,
          category: 'marketing',
          body: 'خصم خاص هذا الأسبوع',
          params: [],
          buttons: [],
        }),
      }),
    );
  });
});
