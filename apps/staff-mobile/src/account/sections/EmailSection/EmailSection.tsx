import {
  t,
  type,
  useTheme,
  AppText,
  AccountCard,
  AccountField,
  passwordInput,
} from '@ab/mobile-kit';
import type { EmailSectionProps } from './EmailSection.types';
import { useEmailSection } from './use-email-section';

export function EmailSection(props: EmailSectionProps) {
  const { color } = useTheme();
  const s = useEmailSection(props);
  return (
    <AccountCard
      title={t.account.email.title}
      onSave={s.save}
      pending={s.action.pending}
      disabled={s.typed === ''}
      error={s.action.errors.form}
      notice={s.action.notice}
    >
      <AppText
        style={{
          fontFamily: type.ui[500],
          fontSize: type.size.sm,
          lineHeight: type.lineHeight(type.size.sm),
          color: color.ink2,
        }}
      >
        {s.current}
      </AppText>
      <AccountField
        label={t.account.email.label}
        value={s.email}
        onChangeText={s.setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        ltr
        hint={t.account.email.hint}
        error={s.action.errors.email}
      />
      <AccountField
        {...passwordInput(t.account.currentPassword)}
        value={s.password}
        onChangeText={s.setPassword}
        error={s.action.errors.current_password}
      />
    </AccountCard>
  );
}
