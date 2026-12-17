import { assetStatementsOf } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { appLinksRoutes as routes } from '@/modules/platform/app-links/app-links.routes';

describe('appLinksRoutes', () => {
  it('serves the exact Digital Asset Links path, public, under the app-links tag', () => {
    expect([routes.assetLinks.method, routes.assetLinks.path]).toEqual([
      'GET',
      '/.well-known/assetlinks.json',
    ]);
    expect(routes.assetLinks.isPublic).toBe(true);
    expect(routes.assetLinks.tags).toEqual(['app-links']);
    expect(routes.assetLinks).not.toHaveProperty('permissions');
  });

  it('reads the statements and refuses an empty list or a statement without a fingerprint', () => {
    const body = assetStatementsOf('api.ayatalbayan.com');
    expect(routes.assetLinks.response.parse(body)).toEqual(body);
    expect(routes.assetLinks.response.safeParse([]).success).toBe(false);
    const [one] = body;
    const bare = { ...one, target: { ...one?.target, sha256_cert_fingerprints: [] } };
    expect(routes.assetLinks.response.safeParse([bare]).success).toBe(false);
  });
});
