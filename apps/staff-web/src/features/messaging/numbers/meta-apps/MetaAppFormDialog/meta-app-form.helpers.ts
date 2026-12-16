import type { MetaAppCreate, MetaAppView } from '@ab/shared';
import type { MetaAppValues } from './MetaAppFormDialog.types';

const EMPTY: MetaAppValues = {
  label: '',
  business_id: '',
  app_id: '',
  api_version: '',
  enabled: true,
};

/** A new app starts empty and enabled; an edit starts from the record. */
export function metaAppValues(view?: MetaAppView): MetaAppValues {
  if (!view) return EMPTY;
  const { label, app_id, api_version, enabled } = view;
  return { label, business_id: view.business_id ?? '', app_id, api_version, enabled };
}

/** The body the route's schema then checks and trims. */
export const metaAppBody = (values: MetaAppValues): MetaAppCreate => ({
  ...values,
  business_id: values.business_id.trim() === '' ? null : values.business_id,
});
