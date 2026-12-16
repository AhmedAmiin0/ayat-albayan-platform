import { describe, expect, it } from 'vitest';
import { metaAppView } from '@/modules/messaging/numbers/meta-apps/admin/meta-apps.mapper';
import { metaAppRow } from '@/modules/messaging/numbers/meta-apps/store/tests/meta-apps.fakes';

describe('metaAppView', () => {
  it('a row → its view: has_<secret> flags and the linked count, no value', () => {
    const status = new Map([[metaAppRow().id, { access_token: '2026-12-16T10:00:00Z' }]]);
    expect(metaAppView(metaAppRow(), { status, linked: 2 })).toEqual({
      id: metaAppRow().id,
      label: 'Academy app',
      business_id: '5550001',
      app_id: '3000000009',
      api_version: 'v23.0',
      enabled: true,
      updated_at: '2026-12-16T10:00:00Z',
      has_app_secret: false,
      has_verify_token: false,
      has_access_token: true,
      linked_numbers: 2,
    });
  });

  it('an app with no saved secret has every flag false', () => {
    const view = metaAppView(metaAppRow(), { status: new Map(), linked: 0 });
    expect([view.has_app_secret, view.has_verify_token, view.has_access_token]).toEqual([
      false,
      false,
      false,
    ]);
  });
});
