import { afterEach, expect, it, vi } from 'vitest';
import { keepGuestName, keptGuestName } from './guest-name';

afterEach(() => {
  vi.restoreAllMocks();
  sessionStorage.clear();
});

it('keeps the name for the tab, empty before one is typed', () => {
  expect(keptGuestName()).toBe('');
  keepGuestName('سهيلة');
  expect(keptGuestName()).toBe('سهيلة');
});

it('carries on without storage: a private window may block it', () => {
  const blocked = () => {
    throw new DOMException('denied', 'SecurityError');
  };
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
  expect(() => keepGuestName('سهيلة')).not.toThrow();
  expect(keptGuestName()).toBe('');
});
