import { describe, expect, it } from 'vitest';
import { packageRenewalRoutes } from '../package-renewal.routes';
import { renewalPreviewSchema } from '../package-renewal.schemas';

describe('packageRenewalRoutes', () => {
  it('the preview is a read for those who manage the notifications', () => {
    expect(packageRenewalRoutes.preview).toMatchObject({
      method: 'GET',
      path: '/admin/package-renewals/preview',
      permissions: ['notifications.manage'],
      response: renewalPreviewSchema,
    });
  });
});
