import { MUSHAF_FONT_FAMILY, MUSHAF_FONT_PATH } from '@ab/shared/mushaf';
import { describe, expect, it, vi } from 'vitest';
import { loadMushafFont } from '../mushaf-font';
import type { MushafFontPort } from '../mushaf-files.port';

describe('mushaf font', () => {
  it('loads once per loader with the shared family and path', async () => {
    const load = vi.fn(async () => undefined);
    const port: MushafFontPort = { load };
    await Promise.all([loadMushafFont(port), loadMushafFont(port)]);
    await loadMushafFont(port);
    expect(load).toHaveBeenCalledOnce();
    expect(load).toHaveBeenCalledWith({ family: MUSHAF_FONT_FAMILY, path: MUSHAF_FONT_PATH });
  });

  it('tries again after a failed load', async () => {
    const load = vi.fn<MushafFontPort['load']>().mockRejectedValueOnce(new Error('offline'));
    load.mockResolvedValue(undefined);
    const port: MushafFontPort = { load };
    await expect(loadMushafFont(port)).rejects.toThrow('offline');
    await expect(loadMushafFont(port)).resolves.toBeUndefined();
    expect(load).toHaveBeenCalledTimes(2);
  });
});
