import { mockCall } from '@ab/testing/mock-call';
import { PUBLIC_SETTING_DEFAULTS } from '@ab/settings';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { meQuery, t, type Me } from '@ab/web-kit';
import { LeaveGate } from '@/features/teaching/schedule/stand-in/LeaveGate';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const ME: Me = { id: 'u1', email: null, role: 'admin', permissions: ['lessons.write'] };

function show() {
  const client = new QueryClient();
  client.setQueryData(meQuery.queryKey, ME);
  render(
    <QueryClientProvider client={client}>
      <LeaveGate>ok</LeaveGate>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  mockApi.reset();
});

describe('a page of the leave part opened by its address', () => {
  it('waits for the settings before it says whether it exists', async () => {
    mockApi.onRead(() => ({ ...PUBLIC_SETTING_DEFAULTS, hr_leave_lessons_enabled: true }));
    show();
    expect(screen.getByRole('status')).toBeTruthy();
    expect(screen.queryByText(t.common.notFound)).toBeNull();
    expect(await screen.findByText('ok')).toBeTruthy();
  });
});
