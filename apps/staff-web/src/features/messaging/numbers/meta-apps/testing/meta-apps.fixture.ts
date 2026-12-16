import type { MetaAppCheck, MetaAppView } from '@ab/shared';

// Fake ids only.

export const APP_ID = '7a2d3b51-1c8f-4d30-8e2b-4f6c8daf2031';
export const SPARE_ID = '9b3e4c62-2d9a-4e41-9f3c-5a7d9ebf3142';

export const metaAppView = (patch: Partial<MetaAppView> = {}): MetaAppView => ({
  id: APP_ID,
  label: 'Academy app',
  business_id: '5550001',
  app_id: '1234567890',
  api_version: 'v23.0',
  enabled: true,
  updated_at: '2026-12-16T10:00:00.000Z',
  has_app_secret: true,
  has_verify_token: false,
  has_access_token: true,
  linked_numbers: 2,
  ...patch,
});

export const META_APPS: MetaAppView[] = [
  metaAppView(),
  metaAppView({
    id: SPARE_ID,
    label: 'Spare app',
    business_id: null,
    app_id: '2234567890',
    enabled: false,
    has_app_secret: false,
    has_access_token: false,
    linked_numbers: 0,
  }),
];

export const metaAppCheck = (patch: Partial<MetaAppCheck> = {}): MetaAppCheck => ({
  server_now: '2026-12-16T10:00:00.000Z',
  token: {
    valid: true,
    type: 'SYSTEM_USER',
    expires_at: null,
    scopes: ['whatsapp_business_messaging'],
  },
  numbers: [
    {
      id: 'c1d2e3f4-0000-4000-8000-000000000001',
      label: 'Notifications line',
      enabled: true,
      ok: true,
      status: 'CONNECTED',
      quality_rating: 'GREEN',
    },
    {
      id: 'c1d2e3f4-0000-4000-8000-000000000002',
      label: 'Spare line',
      enabled: false,
      ok: false,
      status: null,
      quality_rating: null,
    },
  ],
  ...patch,
});
