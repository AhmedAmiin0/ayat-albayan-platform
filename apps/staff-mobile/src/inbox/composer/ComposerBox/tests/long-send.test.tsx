import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { z } from 'zod';
import { WA_TEXT_MAX } from '@ab/shared';
import { clearComposerDrafts } from '@/inbox/composer/draft-store';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';
import { message } from '@/inbox/shared/thread-fixtures';
import { showComposer } from './composer-box.testing';

const mockApiSend = jest.fn();
const mockApi = mockCall();
const GATE = { open: true, reason: null, queued: 0 };
mockApi.onRead(byPath(jest.fn(async (path: string) => (path.includes('saved') ? [] : GATE))));
mockApi.onWrite(bySend((...mockArgs: unknown[]) => mockApiSend(...mockArgs)));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const box = () => screen.getByLabelText(t.crm.inbox.composer.placeholder);
const send = () => screen.getByRole('button', { name: t.inbox.composer.send });
const line = (i: number) => `سطر ${i} `.padEnd(24, 'ب');
const PASTE = Array.from({ length: 200 }, (_, i) => line(i)).join('\n');

const textSent = z.object({ text: z.string(), clientRequestId: z.string() });
type TextSent = z.infer<typeof textSent>;
const sentBodies = (): TextSent[] =>
  mockApiSend.mock.calls.map((args: unknown[]) => textSent.parse(args[2]));

/** The API answers each part with its own row, as it would. */
const answerEach = () =>
  mockApiSend.mockImplementation(async (_p: unknown, _m: unknown, body: TextSent) =>
    message({ id: body.clientRequestId, body: body.text, direction: 'outbound' }),
  );

afterEach(() => clearComposerDrafts());
beforeEach(() => jest.clearAllMocks());

test('a 5,000-character paste on 200 lines goes as consecutive parts: every character sent', async () => {
  expect(PASTE).toHaveLength(200 * 25 - 1);
  answerEach();
  await showComposer();
  await fireEvent.changeText(box(), PASTE);
  await fireEvent.press(send());
  await waitFor(() => expect(mockApiSend).toHaveBeenCalledTimes(2));
  const parts = sentBodies();
  parts.forEach((part) => expect(part.text.length).toBeLessThanOrEqual(WA_TEXT_MAX));
  expect(parts.map((part) => part.text).join('\n')).toBe(PASTE);
  expect(new Set(parts.map((part) => part.clientRequestId)).size).toBe(2);
  expect(box()).toHaveDisplayValue('');
});

test('the first part refused: the whole paste comes back to the box, nothing else is sent', async () => {
  mockApiSend.mockRejectedValue(Object.assign(new Error('refused'), { status: 422 }));
  await showComposer();
  await fireEvent.changeText(box(), PASTE);
  await fireEvent.press(send());
  await waitFor(() => expect(box()).toHaveDisplayValue(PASTE));
  expect(mockApiSend).toHaveBeenCalledTimes(1);
});

test('a later part refused: what was not sent comes back to the box', async () => {
  answerEach();
  mockApiSend
    .mockImplementationOnce(async (_p: unknown, _m: unknown, body: TextSent) =>
      message({ id: body.clientRequestId, body: body.text, direction: 'outbound' }),
    )
    .mockRejectedValueOnce(Object.assign(new Error('refused'), { status: 422 }));
  await showComposer();
  await fireEvent.changeText(box(), PASTE);
  await fireEvent.press(send());
  await waitFor(() => expect(mockApiSend).toHaveBeenCalledTimes(2));
  const second = sentBodies()[1];
  await waitFor(() => expect(box()).toHaveDisplayValue(second?.text ?? '?'));
});
