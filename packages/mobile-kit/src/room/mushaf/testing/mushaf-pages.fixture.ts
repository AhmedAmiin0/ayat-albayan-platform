// Test data only: fake ports over the shared page files (PAGE_ONE, PAGE_TWO).
import type { MushafFilesPort, MushafFontPort } from '@ab/client-core/mushaf';
import { pageFileAt } from '@ab/client-core/mushaf/testing';

/** Page 1 and 2 of the shared fixture; any other page is page 2's text under its number. */
export function fakeFiles(): MushafFilesPort & { json: jest.Mock } {
  return { json: jest.fn(async (path: string) => pageFileAt(path)) };
}

export const failingFiles = (): MushafFilesPort => ({
  json: async () => Promise.reject(new Error('offline')),
});

export const fakeFont = (): MushafFontPort => ({ load: jest.fn(async () => undefined) });
