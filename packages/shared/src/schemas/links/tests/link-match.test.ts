import { describe, expect, it } from 'vitest';
import { claimedRows, doubleClaims, linkRowOf } from '../link-match';
import { LINK_AUDIENCES } from '../link-audiences';
import type { LinkRow } from '../link-audiences.schemas';

describe('linkRowOf', () => {
  it('finds the customer row of a report link', () => {
    const row = linkRowOf('https://app.ayatalbayan.com/report/abc');
    expect(row).toMatchObject({ audience: 'customer', app: 'family', prefix: '/report/' });
  });

  it('tells the family join link from the shared guest join link by host', () => {
    expect(linkRowOf('https://family.ayatalbayan.com/join/x')?.audience).toBe('customer');
    expect(linkRowOf('https://app.ayatalbayan.com/join/x')?.audience).toBe('shared');
    expect(linkRowOf('https://api.ayatalbayan.com/join/x')?.audience).toBe('staff');
  });

  it('answers null for an unknown host, an unknown path, http and a non-url', () => {
    expect(linkRowOf('https://evil.example/report/x')).toBeNull();
    expect(linkRowOf('https://app.ayatalbayan.com/admin/x')).toBeNull();
    expect(linkRowOf('http://app.ayatalbayan.com/report/x')).toBeNull();
    expect(linkRowOf('not a url')).toBeNull();
  });

  it('keeps every browser-only link the api builds shared and unclaimed', () => {
    const urls = [
      'https://api.ayatalbayan.com/r/Ab12Cd34Ef',
      'https://api.ayatalbayan.com/pay/tok',
      'https://app.ayatalbayan.com/m/tok',
      'https://app.ayatalbayan.com/s/tok',
      'https://app.ayatalbayan.com/classroom/l1',
      'https://app.ayatalbayan.com/teacher/report/l1',
    ];
    for (const url of urls) {
      expect(linkRowOf(url), url).toMatchObject({ audience: 'shared', app: null, claimed: false });
    }
  });

  it.each(['app', 'family'])('keeps /a/ on %s free for choosing an academy', (host) => {
    const row = linkRowOf(`https://${host}.ayatalbayan.com/a/noor`);
    expect(row).toMatchObject({ audience: 'shared', app: null, claimed: false, prefix: '/a/' });
  });

  it('needs the full prefix, not the bare segment', () => {
    expect(linkRowOf('https://app.ayatalbayan.com/report')).toBeNull();
    expect(linkRowOf('https://app.ayatalbayan.com/reports/x')).toBeNull();
  });
});

describe('claimedRows', () => {
  it('lists only claimed rows of that app', () => {
    const family = claimedRows('family').map((r) => `${r.host}${r.prefix}`);
    expect(family).toEqual([
      'app.ayatalbayan.com/report/',
      'family.ayatalbayan.com/join/',
      'family.ayatalbayan.com/lesson/',
    ]);
    expect(claimedRows('staff').map((r) => r.prefix)).toEqual(['/teacher-report/', '/join/']);
  });
});

describe('doubleClaims', () => {
  const row = (over: Partial<LinkRow>): LinkRow => ({
    audience: 'customer',
    host: 'app.ayatalbayan.com',
    prefix: '/a/',
    app: 'family',
    claimed: true,
    ...over,
  });

  it('finds no prefix claimed twice in the table', () => {
    expect(doubleClaims(LINK_AUDIENCES)).toEqual([]);
  });

  it('flags one host and prefix claimed by two apps', () => {
    expect(doubleClaims([row({}), row({ app: 'staff' })])).toEqual(['app.ayatalbayan.com/a/']);
  });

  it('ignores another prefix and another host', () => {
    const rows = [row({}), row({ prefix: '/b/' }), row({ host: 'api.ayatalbayan.com' })];
    expect(doubleClaims(rows)).toEqual([]);
  });

  it('flags a claimed prefix on the same host as a shared row', () => {
    const shared = row({ audience: 'shared', app: null, claimed: false });
    expect(doubleClaims([row({}), shared])).toEqual(['app.ayatalbayan.com/a/']);
  });
});
