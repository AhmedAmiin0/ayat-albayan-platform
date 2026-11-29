import { View } from 'react-native';
import { space, useTheme } from '../../../theme';
import { t } from '../../../lib/i18n/i18n';
import { HangUpIcon, MicIcon, PhoneIcon } from '../call-icons';
import { RoundButton } from './RoundButton';

/**
 * Every tone and state on the call's cover, in an Arabic and an LTR row, in the current scheme.
 * The press dims the circle with no motion, so reduced motion changes nothing; each circle is
 * 64pt, named by its word, and a toggle reads out its state. On iOS 26 the off control sits on
 * Liquid Glass.
 */
export function RoundButtonShowcase() {
  const { color } = useTheme();
  const row = { flexDirection: 'row', gap: space[4], justifyContent: 'center' } as const;
  return (
    <View style={{ gap: space[6], padding: space[6], backgroundColor: color.cover }}>
      {(['rtl', 'ltr'] as const).map((direction) => (
        <View key={direction} testID={`showcase-${direction}`} style={[row, { direction }]}>
          <RoundButton
            label={t.calls.controls.mute}
            tone="plain"
            pressed={false}
            onPress={() => undefined}
            icon={(ink) => <MicIcon color={ink} />}
          />
          <RoundButton
            label={t.calls.controls.mute}
            tone="plain"
            pressed
            onPress={() => undefined}
            icon={(ink) => <MicIcon color={ink} />}
          />
          <RoundButton
            label={t.calls.controls.accept}
            tone="accept"
            onPress={() => undefined}
            icon={(ink) => <PhoneIcon color={ink} />}
          />
          <RoundButton
            label={t.calls.controls.end}
            tone="end"
            onPress={() => undefined}
            icon={(ink) => <HangUpIcon color={ink} />}
          />
        </View>
      ))}
    </View>
  );
}
