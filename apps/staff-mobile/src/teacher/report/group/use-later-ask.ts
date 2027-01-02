import { useNavigation } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import { Alert } from 'react-native';
import { t } from '@ab/mobile-kit';
import { useTabLeave } from './use-tab-leave';

interface LaterAsk {
  /** Who is missing. */
  body: string;
  onStay: () => void;
}

interface Answers {
  onLater: () => void;
  onStay: () => void;
}

function askLater(body: string, { onLater, onStay }: Answers): void {
  const words = t.reports.group.leave;
  Alert.alert(words.title, body, [
    { text: words.leave, style: 'cancel', onPress: onLater },
    { text: words.stay, onPress: onStay },
  ]);
}

/**
 * While `asks`, leaving the form is held for one question (header back, swipe, Android back):
 * «later» lets the same move go on, «write it now» opens the missing report. The native tab bar
 * cannot be held, so a switch of tab asks right after it, and «write it now» comes back.
 */
export function useLaterAsk(asks: boolean, { body, onStay }: LaterAsk): void {
  const navigation = useNavigation();
  usePreventRemove(asks, ({ data }) =>
    askLater(body, { onLater: () => navigation.dispatch(data.action), onStay }),
  );
  useTabLeave(asks, ({ comeBack, leaveIt }) =>
    askLater(body, {
      onLater: leaveIt,
      onStay: () => {
        comeBack();
        onStay();
      },
    }),
  );
}
