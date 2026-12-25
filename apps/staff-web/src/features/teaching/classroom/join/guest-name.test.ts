import { afterEach, expect, it, vi } from 'vitest';
import { keepGuestName, keptGuestName } from './guest-name';

afterEach(() => {
  vi.restoreAllMocks();
  sessionStorage.clear();
});

it('keeps the name typed on a link for the tab, and off every other link', () => {
  expect(keptGuestName('tok-1')).toBe('');
  keepGuestName({ linkToken: 'tok-1', name: 'سهيلة' });
  expect(keptGuestName('tok-1')).toBe('سهيلة');
  expect(keptGuestName('tok-2')).toBe('');
});

it('carries on without storage: a private window may block it', () => {
  const blocked = () => {
    throw new DOMException('denied', 'SecurityError');
  };
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
  expect(() => keepGuestName({ linkToken: 'tok-1', name: 'سهيلة' })).not.toThrow();
  expect(keptGuestName('tok-1')).toBe('');
});
