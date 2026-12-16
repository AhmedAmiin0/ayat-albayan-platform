import { View } from 'react-native';
import {
  t,
  Button,
  ButtonRow,
  ErrorLine,
  Field,
  InlineConfirm,
  space,
  StatusChip,
} from '@ab/mobile-kit';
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
      {secret.confirming ? (
        <InlineConfirm
          message={secret.clearMessage}
          confirmLabel={t.metaApps.secrets.clear}
          cancelLabel={t.metaApps.actions.cancel}
          tone="danger"
          busy={secret.busy}
          onConfirm={secret.clear}
          onCancel={secret.cancel}
        />
      ) : (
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
              onPress={secret.ask}
            />
          ) : null}
        </ButtonRow>
      )}
    </View>
  );
}
