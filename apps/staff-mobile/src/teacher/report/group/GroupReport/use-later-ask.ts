import { useNavigation } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import { Alert } from 'react-native';
import { t } from '@ab/mobile-kit';

interface LaterAsk {
  /** Who is missing. */
  body: string;
  onStay: () => void;
}

/**
 * While `asks`, leaving the form (header back, swipe, Android back) is held for one question:
 * «later» lets the same move go on, «write it now» opens the missing report.
 */
export function useLaterAsk(asks: boolean, { body, onStay }: LaterAsk): void {
  const navigation = useNavigation();
  usePreventRemove(asks, ({ data }) => {
    const words = t.reports.group.leave;
    Alert.alert(words.title, body, [
      { text: words.leave, style: 'cancel', onPress: () => navigation.dispatch(data.action) },
      { text: words.stay, onPress: onStay },
    ]);
  });
}
