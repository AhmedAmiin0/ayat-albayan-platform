import { useNavigation } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import { Alert } from 'react-native';
import type { StepLines } from '@ab/client-core';
import { useTabLeave } from './use-tab-leave';

export interface LaterAskInput {
  /** Leaving now would forget somebody. */
  asks: boolean;
  /** Who, and what staying or leaving is called. */
  words: StepLines['leave'];
  onStay: () => void;
}

interface Answers {
  onLater: () => void;
  onStay: () => void;
}

function askLater(words: StepLines['leave'], { onLater, onStay }: Answers): void {
  Alert.alert(words.title, words.body, [
    { text: words.leave, style: 'cancel', onPress: onLater },
    { text: words.stay, onPress: onStay },
  ]);
}

/**
 * While `asks`, leaving the form is held for one question (header back, swipe, Android back):
 * «later» lets the same move go on, «write it now» opens the missing report. The native tab bar
 * cannot be held, so a switch of tab asks right after it, and «write it now» comes back.
 */
export function useLaterAsk({ asks, words, onStay }: LaterAskInput): void {
  const navigation = useNavigation();
  usePreventRemove(asks, ({ data }) =>
    askLater(words, { onLater: () => navigation.dispatch(data.action), onStay }),
  );
  useTabLeave(asks, ({ comeBack, leaveIt }) =>
    askLater(words, {
      onLater: leaveIt,
      onStay: () => {
        comeBack();
        onStay();
      },
    }),
  );
}
