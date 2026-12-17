import type { MetaAppView } from '@ab/shared';

/** A saved Meta app with two of its three secrets and two linked numbers; `over` replaces any. */
export function aMetaApp(over: Partial<MetaAppView> = {}): MetaAppView {
  return {
    id: '7a2d3b51-1c8f-4d30-8e2b-4f6c8daf2031',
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
    ...over,
  };
}

export const SECOND_APP_ID = '9b3e4c62-2d9a-4e41-9f3c-5a7d9ebf3142';
