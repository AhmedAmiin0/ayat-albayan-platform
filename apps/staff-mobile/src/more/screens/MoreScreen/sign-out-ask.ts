import { hasUnsentForms } from '@ab/client-core';
import { Alert } from 'react-native';
import { t } from '@ab/mobile-kit';

function askFirst(signOut: () => void): void {
  const { title, body, stay } = t.reports.signOut;
  Alert.alert(title, body, [
    { text: t.auth.logout, style: 'destructive', onPress: signOut },
    { text: stay, style: 'cancel' },
  ]);
}

/** Signing out closes every screen: a report form that holds words of its own asks first. */
export function signOutAsk(signOut: () => void): void {
  if (hasUnsentForms()) askFirst(signOut);
  else signOut();
}
