import { threadHref, threadPath } from './thread-links';

test('a thread route encodes the + of the phone', () => {
  expect(threadHref('+15550000000')).toBe('/inbox/thread/%2B15550000000');
});

test('a thread API path encodes the + of the phone', () => {
  expect(threadPath('+15550000000')).toBe('/threads/%2B15550000000');
});

test('a phone without a + keeps its digits as they are', () => {
  expect(threadHref('15550000000')).toBe('/inbox/thread/15550000000');
  expect(threadPath('15550000000')).toBe('/threads/15550000000');
});
