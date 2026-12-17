import type { MushafFilesPort, MushafFontPort } from '@ab/client-core/mushaf';
import { pageFileAt } from '@ab/client-core/mushaf/testing';
import { vi } from 'vitest';

// Test data only: fake ports over the shared page files (PAGE_ONE, PAGE_TWO).

/** Page 1 and 2 of the shared fixture; any other page is page 2's text under its number. */
export function fakeFiles(): MushafFilesPort & { json: ReturnType<typeof vi.fn> } {
  return {
    json: vi.fn(async (path: string) => pageFileAt(path)),
  };
}

/** A read that never answers (the page stays loading). */
export const pendingFiles = (): MushafFilesPort => ({ json: () => new Promise(() => undefined) });

export const failingFiles = (): MushafFilesPort => ({
  json: async () => Promise.reject(new Error('offline')),
});

export const fakeFont = (): MushafFontPort => ({ load: vi.fn(async () => undefined) });
