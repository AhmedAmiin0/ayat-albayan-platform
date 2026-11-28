import { describe, expect, it } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { syncErrorText, syncLineText, syncResultText } from './template-sync-text';

const s = t.numbers.templateSync;
const idle = { isPending: false, isError: false, error: null };
const done = { ok: true, meta_count: 3, synced: 2 } as const;

describe('the line under the number card’s sync button', () => {
  it('is empty before the first run', () => {
    expect(syncLineText(idle)).toBe('');
  });

  it('says busy while the sync runs, even over an older answer', () => {
    expect(syncLineText({ ...idle, isPending: true, data: done })).toBe(s.busy);
  });

  it('reads a refused call', () => {
    const error = new ApiError(409, { code: 'module_mode_only' });
    expect(syncLineText({ ...idle, isError: true, error })).toBe(syncErrorText(error));
  });

  it('reads the sync’s answer', () => {
    expect(syncLineText({ ...idle, data: done })).toBe(syncResultText(done));
  });
});
