import { describe, expect, it } from 'vitest';
import { assetLinksJson, assetStatementsOf, intentFiltersOf } from '../asset-links';
import { APP_FINGERPRINTS } from '../app-fingerprints';

const packagesOf = (host: Parameters<typeof assetStatementsOf>[0]) =>
  assetStatementsOf(host).map((s) => s.target.package_name);

describe('assetStatementsOf', () => {
  it('lists both apps on app., the family app on family. and the staff app on api.', () => {
    expect(packagesOf('app.ayatalbayan.com')).toEqual([
      'com.ayatalbayan.family',
      'com.ayatalbayan.admin',
    ]);
    expect(packagesOf('family.ayatalbayan.com')).toEqual(['com.ayatalbayan.family']);
    expect(packagesOf('api.ayatalbayan.com')).toEqual(['com.ayatalbayan.admin']);
  });

  it('carries every fingerprint of the app', () => {
    const [staff] = assetStatementsOf('api.ayatalbayan.com');
    expect(staff?.target.sha256_cert_fingerprints).toEqual(APP_FINGERPRINTS.staff);
    expect(staff?.relation).toEqual(['delegate_permission/common.handle_all_urls']);
  });
});

describe('assetLinksJson', () => {
  it('is pretty JSON with a final newline', () => {
    const text = assetLinksJson('family.ayatalbayan.com');
    expect(text.endsWith(']\n')).toBe(true);
    expect(JSON.parse(text)).toEqual(assetStatementsOf('family.ayatalbayan.com'));
  });
});

describe('intentFiltersOf', () => {
  it('gives one verified https filter per claimed row', () => {
    expect(intentFiltersOf('staff')).toEqual([
      {
        action: 'VIEW',
        autoVerify: true,
        data: [{ scheme: 'https', host: 'app.ayatalbayan.com', pathPrefix: '/teacher-report/' }],
        category: ['BROWSABLE', 'DEFAULT'],
      },
      {
        action: 'VIEW',
        autoVerify: true,
        data: [{ scheme: 'https', host: 'api.ayatalbayan.com', pathPrefix: '/join/' }],
        category: ['BROWSABLE', 'DEFAULT'],
      },
    ]);
  });

  it('never lists the unclaimed feedback link', () => {
    const prefixes = intentFiltersOf('family').flatMap((f) => f.data.map((d) => d.pathPrefix));
    expect(prefixes).not.toContain('/feedback/');
  });
});
