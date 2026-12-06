import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { history, HISTORY_ID } from '@/features/sales/sales/academy.fixtures';
import { renderWithQuery } from '@/features/sales/sales/academy.test-utils';
import { SubscriptionHistory } from '@/features/sales/sales/subscriptions/SubscriptionHistory/SubscriptionHistory';
import { mockCall } from '@ab/testing/mock-call';

// Edits the student's current package: the newest active one, whichever history it opened from.
const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@/features/people/auth', async (orig) => ({
  ...(await orig<object>()),
  usePermissions: () => ({
    permissions: [],
    can: (p: string) => p === 'subscriptions.edit_terms',
  }),
}));

const e = t.salesMoney.usedBeforeEdit;
const URL = `/subscriptions/${HISTORY_ID}/lessons-used-before`;
const STATE = { subscription_id: HISTORY_ID, lessons_used_before: 0, max: 6, blocked: null };
const RESULT = {
  subscription_id: HISTORY_ID,
  lessons_total: 8,
  lessons_used_before: 1,
  lessons_used: 4,
  remaining: 4,
};

function serve(opened: string) {
  mockApi.onRead(async ({ path }) =>
    path === URL ? STATE : { ...history(), subscription_id: opened },
  );
}

afterEach(() => {
  mockApi.reset('read');
  mockApi.reset('write');
});

describe('the history’s «تعديل عدد الحلقات المستخدمة»', () => {
  it('only on the current package, even when the history opened from the old one', async () => {
    serve('old');
    renderWithQuery(<SubscriptionHistory id="old" onClose={vi.fn()} />);
    const buttons = await screen.findAllByRole('button', { name: e.action });
    expect(buttons).toHaveLength(1);
    expect(buttons[0]?.closest('li')?.textContent).toContain('2026-09-01');
  });

  it('saves through PATCH and reads the history again', async () => {
    serve(HISTORY_ID);
    renderWithQuery(<SubscriptionHistory id={HISTORY_ID} onClose={vi.fn()} />);
    fireEvent.click(await screen.findByRole('button', { name: e.action }));
    const dialog = within(await screen.findByRole('dialog', { name: e.title }));
    fireEvent.click(await dialog.findByRole('button', { name: t.salesMoney.usedBeforeMore }));
    mockApi.onWrite(() => RESULT);
    fireEvent.click(dialog.getByRole('button', { name: e.save }));
    await vi.waitFor(() =>
      expect(mockApi.writes()).toContainEqual({
        method: 'PATCH',
        path: URL,
        body: { lessonsUsedBefore: 1 },
      }),
    );
    const historyReads = () =>
      mockApi
        .reads()
        .map((r): [string] => [r.path])
        .filter((c) => c[0] !== URL).length;
    await vi.waitFor(() => expect(historyReads()).toBe(2));
  });
});
