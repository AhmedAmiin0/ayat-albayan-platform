import en from '@ab/shared/i18n/en.json';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { ApiError } from '@ab/web-kit';
import { thread } from '@/features/messaging/inbox/testing/inbox-fixture';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { UNSAVED } from '@/features/messaging/inbox/testing/unsaved-fixture';
import { SaveNumber } from '@/features/messaging/inbox/threads/pane/ThreadPane/SaveNumber';

vi.mock('@ab/web-kit/lib/i18n/i18n', async (orig) => ({ ...(await orig<object>()), t: en }));
vi.mock('@ab/web-kit/lib/i18n/locale', async (orig) => ({
  ...(await orig<object>()),
  locale: 'en',
}));
const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

describe('saving the number of a chat, English', () => {
  it('the button and a refusal read in English', async () => {
    const say = vi.fn();
    mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'own_number' })));
    renderWithClient(<SaveNumber thread={thread(UNSAVED)} onNotice={say} />);
    fireEvent.click(screen.getByRole('button', { name: 'Save as a new lead' }));
    const message = en.inbox.saveNumber.errors.own_number;
    await waitFor(() => expect(say).toHaveBeenLastCalledWith({ tone: 'error', message }));
  });
});
