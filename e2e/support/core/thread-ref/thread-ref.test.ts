import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { test } from 'node:test';
import { teacherChatPath, threadRefOf } from './thread-ref.ts';

const PHONE = '+966500000001';

test('threadRefOf is the API ref: t_ + base64url HMAC-SHA256 of the E.164', () => {
  const ref = threadRefOf(PHONE);
  assert.match(ref, /^t_[A-Za-z0-9_-]{43}$/);
  const mac = createHmac('sha256', 'e2e-thread-ref-secret-0123456789abcdef').update(PHONE);
  assert.equal(ref, `t_${mac.digest('base64url')}`);
  assert.notEqual(threadRefOf('+966500000002'), ref);
});

test('teacherChatPath opens the chat by its ref, never the phone', () => {
  assert.equal(teacherChatPath(PHONE), `/teacher/chats/${threadRefOf(PHONE)}`);
  assert.ok(!teacherChatPath(PHONE).includes('966500000001'));
});
