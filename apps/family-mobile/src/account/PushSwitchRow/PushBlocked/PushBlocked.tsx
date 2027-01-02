import { Button, t, WarnLine } from '@ab/mobile-kit';
import { Linking, View } from 'react-native';

/** The switch is on, yet the phone refuses: only its own settings let a notification through. */
export function PushBlocked() {
  const { notificationsBlocked, openPhoneSettings } = t.familyApp.settings;
  return (
    <View accessibilityLiveRegion="polite" style={{ gap: 8, paddingTop: 4 }}>
      <WarnLine message={notificationsBlocked} />
      <Button
        variant="secondary"
        label={openPhoneSettings}
        onPress={() => void Linking.openSettings()}
      />
    </View>
  );
}
