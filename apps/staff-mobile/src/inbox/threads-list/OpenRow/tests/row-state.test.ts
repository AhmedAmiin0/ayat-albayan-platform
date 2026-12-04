import type { VoiceState } from '@/inbox/composer/voice/voice-machine';
import { nothingToSend, recordingOf, sendLocked } from '@/inbox/threads-list/OpenRow/row-state';

const row = { text: 'hello', blocked: false, staged: false, sending: false };
const take = { uri: 'file://note.m4a', ms: 1500, id: 'c5555555-5555-4555-8555-555555555555' };
const states: Record<'idle' | 'arming' | 'holding' | 'sending', VoiceState> = {
  idle: { kind: 'idle' },
  arming: { kind: 'arming' },
  holding: { kind: 'holding' },
  sending: { kind: 'sending', take },
};
const withState = (kind: keyof typeof states) => ({ state: states[kind] });

test('only a note past arming counts as recording', () => {
  expect(recordingOf(null)).toBeNull();
  expect(recordingOf(withState('idle'))).toBeNull();
  expect(recordingOf(withState('arming'))).toBeNull();
  const ui = withState('sending');
  expect(recordingOf(ui)).toBe(ui);
});

test('blank or blocked text has nothing to send unless a file is staged', () => {
  expect(nothingToSend(row)).toBe(false);
  expect(nothingToSend({ ...row, text: '  ' })).toBe(true);
  expect(nothingToSend({ ...row, blocked: true })).toBe(true);
  expect(nothingToSend({ ...row, text: '', staged: true })).toBe(false);
});

test('the send button locks while sending, on empty text, or while a note is going out', () => {
  expect(sendLocked(row, null)).toBe(false);
  expect(sendLocked({ ...row, sending: true }, null)).toBe(true);
  expect(sendLocked({ ...row, text: '' }, null)).toBe(true);
  expect(sendLocked({ ...row, text: '' }, withState('sending'))).toBe(true);
  expect(sendLocked({ ...row, text: '' }, withState('holding'))).toBe(false);
});
