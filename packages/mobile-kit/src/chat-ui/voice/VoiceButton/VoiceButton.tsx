import { Pressable } from 'react-native';
import { useTheme } from '../../../theme';
import type { VoiceButtonProps } from './VoiceButton.types';
import { GLYPH, glyphOf, voiceButtonStyle } from './voice-button.helpers';

/** WhatsApp's round play / pause (a 44 pt circle in the brand colour). */
export function VoiceButton(p: VoiceButtonProps) {
  const { color } = useTheme();
  const Icon = GLYPH[glyphOf(p)];
  return (
    <Pressable
      testID="voice-button"
      accessibilityRole="button"
      accessibilityLabel={p.label}
      accessibilityState={{ busy: p.busy }}
      onPress={p.onPress}
      onLongPress={p.onLongPress}
      style={voiceButtonStyle(color)}
    >
      <Icon color={color.onLapis} />
    </Pressable>
  );
}
