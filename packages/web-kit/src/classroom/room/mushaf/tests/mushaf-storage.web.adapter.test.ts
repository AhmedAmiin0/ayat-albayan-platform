import { afterEach, describe, expect, it, vi } from 'vitest';
import { webMushafStorage } from '@ab/web-kit/classroom/room/mushaf/mushaf-storage.web.adapter';

describe('web mushaf storage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it('reads, writes and removes in localStorage', () => {
    webMushafStorage.setItem('mushaf:L1', '{"a":1}');
    expect(window.localStorage.getItem('mushaf:L1')).toBe('{"a":1}');
    expect(webMushafStorage.getItem('mushaf:L1')).toBe('{"a":1}');
    webMushafStorage.removeItem('mushaf:L1');
    expect(webMushafStorage.getItem('mushaf:L1')).toBeNull();
  });

  it('never throws when the storage is blocked or full', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    expect(() => webMushafStorage.setItem('k', 'v')).not.toThrow();
    expect(webMushafStorage.getItem('k')).toBeNull();
  });
});
