import { useState } from 'react';
import { t, ltr, accountMessage, useAccountAction } from '@ab/mobile-kit';
import { changeEmail } from '@/account/hooks/account-api';
import type { EmailSectionProps } from './EmailSection.types';

/** R-ACC-03: the sign-in email changes at once and needs the current password. */
export function useEmailSection({ profile }: EmailSectionProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const action = useAccountAction({
    run: changeEmail,
    success: t.account.toast.email,
    onDone: () => {
      setEmail('');
      setPassword('');
    },
  });
  const typed = email.trim();

  const save = () => {
    const found = {
      ...(typed.includes('@') ? {} : { email: accountMessage('invalid_email') }),
      ...(password === '' ? { current_password: accountMessage('password_required') } : {}),
    };
    if (Object.keys(found).length > 0) {
      action.reject(found);
      return;
    }
    action.submit({ email: typed, current_password: password });
  };

  return {
    action,
    email,
    setEmail,
    password,
    setPassword,
    typed,
    save,
    current: profile.email
      ? t.account.email.current.replace('{email}', ltr(profile.email))
      : t.account.mobile.emailNone,
  };
}
