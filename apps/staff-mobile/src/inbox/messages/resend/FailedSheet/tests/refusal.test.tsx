import type { MessageView } from '@ab/shared';
import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { failed, PHONE } from '@/inbox/shared/thread-fixtures';
import { FailedSheet } from '@/inbox/messages/resend/FailedSheet/FailedSheet';
import { mockCall } from '@ab/testing/mock-call';

// A refused retry (409 with why) tells the chat's notice line why, not a bare error.

const mockApi = mockCall();
mockApi.onRead(async () => ({}));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const onError = jest.fn();

async function retryRefused(code: string) {
  mockApi.onWrite(() => Promise.reject(new ApiError(409, { code, message: code })));
  const m: MessageView = { ...failed, error_code: '131056' };
  await renderWithQuery(
    <FailedSheet phone={PHONE} message={m} onClose={jest.fn()} onError={onError} />,
  );
  const s = within(screen.getByTestId('failed-sheet'));
  await fireEvent.press(s.getByRole('button', { name: t.messages.retry }));
}

beforeEach(() => {
  mockApi.reset('write');
  onError.mockReset();
});

test.each([
  ['expired', t.messages.errors.expired],
  ['stale', t.messages.retryRefusal.stale],
  ['uncertain_checking', t.messages.retryRefusal.uncertain_checking],
])('409 %s: its text on the notice line', async (code, text) => {
  await retryRefused(code);
  await waitFor(() => expect(onError).toHaveBeenCalledWith(text));
});
