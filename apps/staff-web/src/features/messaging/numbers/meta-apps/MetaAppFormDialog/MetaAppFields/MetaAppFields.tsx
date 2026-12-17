import { CheckField } from '@/components/settings/fields/CheckField';
import { t } from '@ab/web-kit';
import type { MetaAppFieldsProps } from './MetaAppFields.types';

/** The app's values, each bound to the form; the ids and the version read left to right. */
export function MetaAppFields({ form, messages }: MetaAppFieldsProps) {
  return (
    <div className="grid gap-4">
      <form.AppField name="label">
        {(f) => <f.TextField label={t.metaApps.fields.label} required maxLength={60} />}
      </form.AppField>
      <form.AppField name="app_id">
        {(f) => (
          <f.TextField label={t.metaApps.fields.app_id} required dir="ltr" messages={messages} />
        )}
      </form.AppField>
      <form.AppField name="business_id">
        {(f) => <f.TextField label={t.metaApps.fields.business_id} dir="ltr" messages={messages} />}
      </form.AppField>
      <form.AppField name="api_version">
        {(f) => (
          <f.TextField
            label={t.metaApps.fields.api_version}
            hint={t.metaApps.form.versionHint}
            required
            dir="ltr"
            messages={messages}
          />
        )}
      </form.AppField>
      <form.Field name="enabled">
        {(f) => (
          <CheckField
            label={t.metaApps.fields.enabled}
            checked={f.state.value}
            onChange={f.handleChange}
          />
        )}
      </form.Field>
    </div>
  );
}
