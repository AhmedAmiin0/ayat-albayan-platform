import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { UsersPage } from '@/features/people/users/UsersPage';
import { fakeApi, granted, renderWithClient } from '@/features/people/users/users-test-kit';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({ permissions: [...granted], can: (p: string) => granted.has(p) }),
}));

describe('UsersPage: a failed list is not «loading» (UX-R2-21)', () => {
  beforeEach(() => {
    granted.clear();
    granted.add('users.read');
    const answers = fakeApi();
    let failed = false;
    mockApi.reset('read');
    mockApi.onRead(async ({ path }) => {
      const firstList = path.startsWith('/users?') && !failed;
      failed ||= firstList;
      return firstList ? Promise.reject(new Error('offline')) : answers(path);
    });
  });

  it('shows the error with a retry, never the loading text, and the retry reads again', async () => {
    renderWithClient(<UsersPage tab="accounts" onTab={() => undefined} />);
    const retry = await screen.findByRole('button', { name: t.common.retry });
    expect(screen.queryByText(t.common.loading)).toBeNull();
    fireEvent.click(retry);
    expect(await screen.findByRole('button', { name: 'سارة أحمد' })).toBeTruthy();
  });
});
