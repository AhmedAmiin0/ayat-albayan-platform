import { View } from 'react-native';
import { t, HangUpIcon, PhoneIcon, RoundButton } from '@ab/mobile-kit';
import type { AnswerButtonsProps } from './AnswerButtons.types';

/** Decline and accept, at the bottom of the incoming call screen. */
export function AnswerButtons({ onAccept, onDecline }: AnswerButtonsProps) {
  return (
    <View
      style={{
        marginTop: 'auto',
        width: '100%',
        maxWidth: 320,
        flexDirection: 'row',
        justifyContent: 'space-between',
      }}
    >
      <RoundButton
        label={t.calls.controls.decline}
        tone="end"
        onPress={onDecline}
        icon={(ink) => <HangUpIcon color={ink} size={26} />}
      />
      <RoundButton
        label={t.calls.controls.accept}
        tone="accept"
        onPress={onAccept}
        icon={(ink) => <PhoneIcon color={ink} size={26} />}
      />
    </View>
  );
}
