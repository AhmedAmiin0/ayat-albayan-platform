import type {
  LinkedApp,
  LinkedApps,
  MetaAppRow,
} from '@/modules/messaging/numbers/meta-apps/store';

// Test-only (excluded from the build): a wa_meta_apps row and its loaded secrets, obvious fakes.

export const META_APP_ID = '7a2d3b51-1c8f-4d30-8e2b-4f6c8daf2031';

export function metaAppRow(over: Partial<MetaAppRow> = {}): MetaAppRow {
  return {
    id: META_APP_ID,
    label: 'Academy app',
    business_id: '5550001',
    app_id: '3000000009',
    api_version: 'v23.0',
    enabled: true,
    created_at: '2026-12-16T10:00:00Z',
    updated_at: '2026-12-16T10:00:00Z',
    updated_by: null,
    ...over,
  };
}

export function linkedApps(over: Partial<LinkedApp> = {}): LinkedApps {
  const app: LinkedApp = {
    app_id: '3000000009',
    api_version: 'v23.0',
    secrets: {
      access_token: 'app-token-fake',
      app_secret: 'app-secret-fake',
      verify_token: 'app-verify-fake',
    },
    ...over,
  };
  return new Map([[META_APP_ID, app]]);
}
