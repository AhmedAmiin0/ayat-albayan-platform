// Test-only: the files host as the page signer reads it (excluded from the build by *.fakes.ts).
import { vi } from 'vitest';

/** Downloads answer `manifest`; every path signs to a fake link of its own. */
export const bookStorageFake = (manifest: object) => ({
  download: vi.fn(async () => new TextEncoder().encode(JSON.stringify(manifest))),
  signedDownloads: vi.fn(
    async (input: { paths: readonly string[] }) =>
      new Map(input.paths.map((p) => [p, `https://files.test/${p}?sig`])),
  ),
});
