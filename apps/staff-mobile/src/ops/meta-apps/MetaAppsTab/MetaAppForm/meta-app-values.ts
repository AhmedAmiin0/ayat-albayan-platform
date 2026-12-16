import type { MetaAppView } from '@ab/shared';

const BLANK = {
  label: '',
  business_id: '',
  app_id: '',
  api_version: '',
  enabled: true,
};

/** The form's values: an empty business id is sent as null. */
type MetaAppValues = typeof BLANK;

export function formValues(app: MetaAppView | null): MetaAppValues {
  return app === null
    ? BLANK
    : {
        label: app.label,
        business_id: app.business_id ?? '',
        app_id: app.app_id,
        api_version: app.api_version,
        enabled: app.enabled,
      };
}

export function toBody(values: MetaAppValues) {
  return { ...values, business_id: values.business_id.trim() || null };
}
