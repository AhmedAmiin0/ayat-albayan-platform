import { View } from 'react-native';
import { t, Button, ButtonRow, ErrorLine, Field, space, StatusChip } from '@ab/mobile-kit';
import type { MetaAppSecretProps } from './MetaAppSecret.types';
import { useMetaAppSecret } from './use-meta-app-secret';

export function MetaAppSecret(props: MetaAppSecretProps) {
  const secret = useMetaAppSecret(props);
  return (
    <View style={{ gap: space[2] }}>
      <Field
        label={secret.label}
        value={secret.value}
        onChangeText={secret.setValue}
        placeholder={t.metaApps.secrets.placeholder}
        secureTextEntry
        ltr
        autoCapitalize="none"
        autoCorrect={false}
      />
      <StatusChip {...secret.chip} size="sm" />
      {secret.error ? <ErrorLine message={secret.error} /> : null}
      <ButtonRow>
        <Button
          variant="secondary"
          label={t.metaApps.secrets.save}
          accessibilityLabel={secret.saveLabel}
          busy={secret.busy}
          disabled={secret.blank}
          onPress={secret.save}
        />
        {secret.isSet ? (
          <Button
            variant="danger"
            label={t.metaApps.secrets.clear}
            accessibilityLabel={secret.clearLabel}
            disabled={secret.busy}
            onPress={secret.clear}
          />
        ) : null}
      </ButtonRow>
    </View>
  );
}
