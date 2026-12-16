import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { message, PHONE } from '@/features/messaging/inbox/testing/inbox-fixture';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { MessageActions } from './MessageActions';
import { mockCall } from '@ab/testing/mock-call';

// A refused retry (409 with why) says why instead of nothing or a bare error.

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

afterEach(() => mockApi.reset('write'));

const failed = message({ direction: 'outbound', status: 'failed', phone_e164: PHONE });

describe('MessageActions: a refused retry', () => {
  it.each([
    ['expired', t.messages.errors.expired],
    ['stale', t.messages.retryRefusal.stale],
    ['uncertain_checking', t.messages.retryRefusal.uncertain_checking],
  ])('409 %s shows its text', async (code, text) => {
    mockApi.onWrite(() => Promise.reject(new ApiError(409, { code, message: code })));
    renderWithClient(<MessageActions message={failed} />);
    fireEvent.click(screen.getByRole('button', { name: t.messages.retry }));
    expect((await screen.findByRole('alert')).textContent).toBe(text);
  });
});
