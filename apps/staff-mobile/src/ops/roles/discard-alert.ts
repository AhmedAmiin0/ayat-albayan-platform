import { t } from '@ab/mobile-kit';
import { Alert } from 'react-native';

/** The native question before unsaved grants are dropped; «keep editing» is the safe default. */
export function askDiscard(leave: () => void): void {
  const D = t.permissions.mobile.discard;
  Alert.alert(D.title, D.body, [
    { text: D.keep, style: 'cancel' },
    { text: D.yes, style: 'destructive', onPress: leave },
  ]);
}
