import type { MetaAppView } from '@ab/shared';
import { t } from '@ab/web-kit';
import type { MetaAppOption } from './MetaAppPicker.types';

const NONE: MetaAppOption = { value: '', label: t.metaApps.picker.none };

/** A stopped app stays pickable and says it is stopped. */
const optionOf = (app: MetaAppView): MetaAppOption => ({
  value: app.id,
  label: app.enabled ? app.label : `${app.label} · ${t.metaApps.fields.disabled}`,
});

/** «بدون» first, then every saved app. */
export const pickerOptions = (apps: readonly MetaAppView[] | undefined): MetaAppOption[] => [
  NONE,
  ...(apps ?? []).map(optionOf),
];
