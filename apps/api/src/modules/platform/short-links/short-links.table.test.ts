import { linkRowOf } from '@ab/shared';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readerOf } from '@/common/settings/settings.fakes';
import type { ShortLinksRepo, ShortLinkRow } from './short-links.repo';
import { linkRow } from './short-links.fakes';
import { ShortLinks } from './short-links.service';
import { ShortLinksSettings } from './short-links.settings';

// docs/72 Part 6: a short link and a managed link's gate, built with the production origins, are
// browser-only rows of the links table.
const NOW = new Date('2026-11-05T12:00:00Z');
const SHARED = { audience: 'shared', app: null, claimed: false };

function linksOf(over: { base?: string; row?: Partial<ShortLinkRow> } = {}): ShortLinks {
  vi.stubEnv('WEB_ORIGIN', 'https://app.ayatalbayan.com,https://family.ayatalbayan.com');
  vi.stubEnv('API_PUBLIC_URL', 'https://api.ayatalbayan.com');
  const row = linkRow({ created_at: NOW.toISOString(), ...over.row });
  const repo = {
    byCode: vi.fn(async () => row),
    refresh: vi.fn(async () => null),
    insert: vi.fn(async (r: ShortLinkRow) => r),
  };
  const settings = readerOf(ShortLinksSettings, { short_link_base: over.base ?? '' });
  return new ShortLinks(repo as unknown as ShortLinksRepo, settings);
}

describe('short links against the links table', () => {
  afterEach(() => vi.unstubAllEnvs());

  it("the default base is the api's shared /r/", async () => {
    const target = 'https://app.ayatalbayan.com/feedback/tok.sig';
    const link = { kind: 'feedback', subject: 'l1:s1', url: target, expiresAt: NOW };
    const url = await linksOf().forTarget(link);
    expect(linkRowOf(url)).toMatchObject({ ...SHARED, host: 'api.ayatalbayan.com', prefix: '/r/' });
  });

  it('a base set to the web host is its shared /r/', async () => {
    const base = await linksOf({ base: 'https://app.ayatalbayan.com/r/' }).base();
    expect(linkRowOf(`${base}Ab12Cd34Ef`)).toMatchObject({
      ...SHARED,
      host: 'app.ayatalbayan.com',
    });
  });

  it("a managed link's code opens the shared web gate /l/", async () => {
    const links = linksOf({ row: { kind: 'managed' } });
    const gate = await links.resolve('Ab12Cd34Ef', NOW);
    expect(linkRowOf(gate ?? '')).toMatchObject({ ...SHARED, prefix: '/l/' });
  });

  it('an unknown code opens nothing and matches no row', async () => {
    const links = linksOf();
    expect(linkRowOf((await links.resolve('bad', NOW)) ?? '')).toBeNull();
  });
});
