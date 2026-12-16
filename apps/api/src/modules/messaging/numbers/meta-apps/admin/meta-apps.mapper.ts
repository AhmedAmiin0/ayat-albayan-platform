import { metaAppViewSchema, type MetaAppView } from '@ab/shared';
import { asResponse } from '@/common/http/returns';
import type { MetaAppRow, MetaAppSecretStatus } from '@/modules/messaging/numbers/meta-apps/store';

/** A view never carries a secret value: only whether each one is saved (docs/71 part 1). */
export function metaAppView(
  row: MetaAppRow,
  input: { status: MetaAppSecretStatus; linked: number },
): MetaAppView {
  const saved = input.status.get(row.id) ?? {};
  return asResponse(metaAppViewSchema, {
    id: row.id,
    label: row.label,
    business_id: row.business_id,
    app_id: row.app_id,
    api_version: row.api_version,
    enabled: row.enabled,
    updated_at: row.updated_at,
    has_app_secret: saved.app_secret !== undefined,
    has_verify_token: saved.verify_token !== undefined,
    has_access_token: saved.access_token !== undefined,
    linked_numbers: input.linked,
  });
}
