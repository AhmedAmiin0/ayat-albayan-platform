import { ApiError, t } from '@ab/mobile-kit';
import { joinError, opensAtLine, sentNote } from './join-text';

test.each([
  'classroom_not_configured',
  'join_not_open_yet',
  'join_closed',
  'forbidden',
  'lesson_not_found',
])('%s reads in words', (code) => {
  const text: Record<string, string> = t.classroom.error;
  expect(joinError(new ApiError(403, { code, message: code }))).toBe(text[code]);
});

test('an unknown code or a non-API error reads «unknown»', () => {
  expect(joinError(new ApiError(500, { code: 'boom' }))).toBe(t.classroom.error.unknown);
  expect(joinError(new Error('network'))).toBe(t.classroom.error.unknown);
});

test('the opening time is on the Riyadh clock (UTC+3)', () => {
  const line = opensAtLine('2026-10-03T12:45:00.000Z', '24', 'Asia/Riyadh');
  expect(line).toBe(t.classroom.opensAt.replace('{time}', '15:45'));
});

describe('sentNote', () => {
  const result = {
    expires_at: '2026-01-01T00:00:00Z',
    replayed: false,
    message_status: 'sent' as const,
  };

  it('says the gate is closed when the message is only queued', () => {
    expect(sentNote({ ...result, message_status: 'queued', replayed: true })).toBe(
      t.inbox.messagingOff,
    );
  });

  it('says sent, or sent again on a replay', () => {
    expect(sentNote(result)).toBe(t.classroom.linkSent);
    expect(sentNote({ ...result, replayed: true })).toBe(t.classroom.linkResent);
  });
});
