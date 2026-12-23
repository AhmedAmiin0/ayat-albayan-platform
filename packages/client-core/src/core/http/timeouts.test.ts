import { expect, test } from 'vitest';
import {
  isRead,
  READ_TIMEOUT_MS,
  readTimeoutFor,
  SEND_TIMEOUT_MS,
  SLOW_READ_TIMEOUT_MS,
  SLOW_SEND_TIMEOUT_MS,
  sendTimeoutFor,
  uploadTimeoutFor,
} from './timeouts';

test('only GET and HEAD are reads', () => {
  const reads = [undefined, 'get', 'HEAD'].map((method) => isRead(method ? { method } : {}));
  expect(reads).toEqual([true, true, true]);
  const writes = ['POST', 'PATCH', 'PUT', 'DELETE'].map((method) => isRead({ method }));
  expect(writes).toEqual([false, false, false, false]);
  expect(isRead()).toBe(true);
});

test('chat files, PDF pages and booking media: the slow deadline; other reads: normal', () => {
  const chat = '/threads/%2B9665/messages/m1';
  const media = '/threads/%2B9665/media/m1';
  const slow = [`${chat}/file`, `${chat}/file?download=1`, `${chat}/pdf/2`, media];
  expect(slow.map(readTimeoutFor)).toEqual(Array<number>(4).fill(SLOW_READ_TIMEOUT_MS));
  const normal = ['/threads?page=1', '/threads/%2B9665', `${chat}/files`, `${media}/x`];
  expect(normal.map(readTimeoutFor)).toEqual(Array<number>(4).fill(READ_TIMEOUT_MS));
});

test('a chat send gets 30 s; the admin batch writes get the slow deadline', () => {
  expect(SEND_TIMEOUT_MS).toBe(30_000);
  const sends = ['/threads/%2B9665/text', '/threads/%2B9665/template', '/messages/m1/retry'];
  expect(sends.map(sendTimeoutFor)).toEqual(Array<number>(3).fill(SEND_TIMEOUT_MS));
  const batch = [
    '/admin/google/reconcile',
    '/admin/numbers/import',
    '/admin/numbers/n1/templates/sync',
    '/payouts/2026-09/generate',
    '/leads/assign-unassigned',
    '/schedule-rules/refresh',
    // Outbox-waiting writes, a chat file, Meta and Google calls (review of PR #667).
    '/lessons/l1/join-link',
    '/lessons/l1/feedback-request',
    '/threads/%2B9665/file',
    '/threads/%2B9665/messages/m1/reaction',
    '/calls/permission/%2B9665/request',
    '/messaging/templates',
    '/messaging/templates/renewal_due/submit',
    '/admin/numbers',
    '/admin/google/teachers/t1/calendar-owner',
    '/admin/google/items/i1/retry',
  ];
  expect(batch.map(sendTimeoutFor)).toEqual(Array<number>(16).fill(SLOW_SEND_TIMEOUT_MS));
  const normal = ['/lessons/l1/join-link/url', '/messaging/templates/k/line', '/admin/numbers/n1'];
  expect(normal.map(sendTimeoutFor)).toEqual(Array<number>(3).fill(SEND_TIMEOUT_MS));
});

test('the price list PDF waits as long as a render: the API starts its browser for each list', () => {
  expect(sendTimeoutFor('/pricing/list-pdf')).toBe(SLOW_SEND_TIMEOUT_MS);
  expect(sendTimeoutFor('/pricing/list')).toBe(SEND_TIMEOUT_MS);
});

test('a contacts CSV upload (up to 5 MB, parsed on the server) gets the slow send deadline', () => {
  expect(sendTimeoutFor('/crm/contact-imports')).toBe(SLOW_SEND_TIMEOUT_MS);
  expect(sendTimeoutFor('/crm/contact-imports/i1/run')).toBe(SEND_TIMEOUT_MS);
});

test('an upload has two minutes plus one per MiB, so a slow line still finishes a big file', () => {
  const MIB = 1024 * 1024;
  expect(uploadTimeoutFor(0)).toBe(120_000);
  expect(uploadTimeoutFor(1)).toBe(180_000);
  expect(uploadTimeoutFor(10 * MIB)).toBe(120_000 + 10 * 60_000);
  expect(uploadTimeoutFor(10 * MIB + 1)).toBe(120_000 + 11 * 60_000);
});
