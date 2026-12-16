import { META_APP_SECRET_NAMES } from '@ab/shared';
import { View } from 'react-native';
import { t, Button, Note, space, SwitchRow } from '@ab/mobile-kit';
import { MetaAppSecret } from './MetaAppSecret';
import type { MetaAppFormProps } from './MetaAppForm.types';
import { useMetaAppForm } from './use-meta-app-form';

/** The app's fields; once saved, its write-only secrets one by one under them. */
export function MetaAppForm(props: MetaAppFormProps) {
  const { form, app, ids } = useMetaAppForm(props);
  return (
    <View style={{ gap: space[4] }}>
      <form.AppForm>
        <form.FormFrame submitLabel={t.metaApps.actions.save} messages={t.metaApps.errors}>
          <form.AppField name="label">
            {(f) => <f.TextField label={t.metaApps.fields.label} messages={t.metaApps.errors} />}
          </form.AppField>
          <form.AppField name="business_id">
            {(f) => <f.TextField label={t.metaApps.fields.business_id} {...ids} />}
          </form.AppField>
          <form.AppField name="app_id">
            {(f) => <f.TextField label={t.metaApps.fields.app_id} required {...ids} />}
          </form.AppField>
          <form.AppField name="api_version">
            {(f) => (
              <f.TextField
                label={t.metaApps.fields.api_version}
                hint={t.metaApps.form.versionHint}
                required
                {...ids}
              />
            )}
          </form.AppField>
          <form.AppField name="enabled">
            {(f) => (
              <SwitchRow
                label={t.metaApps.fields.enabled}
                value={f.state.value}
                onChange={f.handleChange}
              />
            )}
          </form.AppField>
        </form.FormFrame>
      </form.AppForm>
      {app ? <Note>{t.metaApps.secrets.writeOnly}</Note> : null}
      {app
        ? META_APP_SECRET_NAMES.map((name) => <MetaAppSecret key={name} app={app} name={name} />)
        : null}
      <Button variant="ghost" label={t.metaApps.actions.cancel} onPress={props.onClose} />
    </View>
  );
}
