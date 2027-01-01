import { ApiError, t } from '@ab/mobile-kit';
import { sendError } from '@/inbox/messages/hooks/message-text/message-text';

// A refused correction says why, from inbox.correction.errors.
test.each([
  ['correction_not_in_thread', t.inbox.correction.errors.correction_not_in_thread],
  ['not_correctable', t.inbox.correction.errors.not_correctable],
  ['not_your_message', t.inbox.correction.errors.not_your_message],
  ['correction_other_number', t.inbox.correction.errors.correction_other_number],
  ['too_long', t.inbox.correction.errors.too_long],
  ['number_hidden', t.inbox.correction.errors.number_hidden],
])('%s', (code, text) => {
  expect(sendError(new ApiError(code === 'not_your_message' ? 403 : 400, { code }))).toBe(text);
});

test('the send codes still win, and an unknown code is the plain failure', () => {
  expect(sendError(new ApiError(400, { code: 'session_closed' }))).toBe(t.inbox.error.session_closed);
  expect(sendError(new ApiError(400, { code: 'nope' }))).toBe(t.inbox.error.send_failed);
});
