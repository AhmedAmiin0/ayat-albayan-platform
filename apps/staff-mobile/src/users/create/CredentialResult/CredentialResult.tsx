import { AppText, Button, Section, t, type, useTheme } from '@ab/mobile-kit';
import type { CredentialResultProps } from './CredentialResult.types';
import { IssuedValue } from './IssuedValue';

/**
 * The password or invite link, shown ONCE: it lives in the caller's state only (never the query
 * cache or storage) and is gone when this closes.
 */
export function CredentialResult({ title, credential, onClose }: CredentialResultProps) {
  const { color } = useTheme();
  return (
    <Section title={title}>
      {credential ? (
        <IssuedValue credential={credential} />
      ) : (
        <AppText style={{ fontFamily: type.ui[400], fontSize: type.size.sm, color: color.ink }}>
          {t.users.result.setDone}
        </AppText>
      )}
      <Button
        variant={credential ? 'secondary' : 'primary'}
        label={t.users.result.close}
        onPress={onClose}
      />
    </Section>
  );
}
